use base64::Engine;
use serde::{Deserialize, Serialize};
use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Manager, State};

const IMAGE_EXTS: [&str; 7] = ["png", "jpg", "jpeg", "gif", "webp", "svg", "avif"];
const MAX_TEXT_BYTES: u64 = 32 * 1024 * 1024;
const MAX_IMAGE_BYTES: u64 = 32 * 1024 * 1024;
const MAX_EXPORT_BYTES: u64 = 64 * 1024 * 1024;
const MARKER_DIR: &str = ".netral";

#[derive(Default)]
pub struct VaultState(pub Mutex<Option<PathBuf>>);

#[derive(Serialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct VaultInfo {
    pub name: String,
    pub path: String,
}

#[derive(Serialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct FileEntry {
    pub path: String,
    pub rel_path: String,
    pub name: String,
    pub file_name: String,
    pub kind: String,
    pub modified: u64,
    pub created: u64,
    pub size: u64,
}

#[derive(Serialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct ExternalFile {
    pub name: String,
    pub path: String,
    pub contents: String,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase", default)]
pub struct Settings {
    pub vault_path: Option<String>,
    pub appearance: String,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            vault_path: None,
            appearance: "light".to_string(),
        }
    }
}

fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

fn settings_path(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_config_dir()
        .map_err(|e| format!("Could not resolve the app data folder: {e}"))?;
    Ok(dir.join("settings.json"))
}

fn read_settings(app: &AppHandle) -> Settings {
    let Ok(path) = settings_path(app) else {
        return Settings::default();
    };
    let Ok(raw) = fs::read_to_string(&path) else {
        return Settings::default();
    };
    serde_json::from_str(&raw).unwrap_or_default()
}

fn write_settings(app: &AppHandle, settings: &Settings) -> Result<(), String> {
    let path = settings_path(app)?;
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("Could not create the config folder: {e}"))?;
    }
    let raw = serde_json::to_string_pretty(settings)
        .map_err(|e| format!("Could not serialize settings: {e}"))?;
    atomic_write(&path, raw.as_bytes())
}

fn atomic_write(path: &Path, bytes: &[u8]) -> Result<(), String> {
    let parent = path.parent().ok_or("Invalid destination path")?;
    fs::create_dir_all(parent).map_err(|e| format!("Could not create folder: {e}"))?;
    let file_name = path
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_else(|| "file".to_string());
    let tmp = parent.join(format!(
        ".{file_name}.{}.tmp",
        SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0)
    ));
    {
        let mut file = fs::File::create(&tmp).map_err(|e| format!("Could not write file: {e}"))?;
        file.write_all(bytes)
            .map_err(|e| format!("Could not write file: {e}"))?;
        file.sync_all()
            .map_err(|e| format!("Could not flush file: {e}"))?;
    }
    fs::rename(&tmp, path).map_err(|e| {
        let _ = fs::remove_file(&tmp);
        format!("Could not finalize file: {e}")
    })
}

fn kind_for_ext(ext: &str) -> Option<&'static str> {
    match ext {
        "netdeck" => Some("deck"),
        "netblock" => Some("block"),
        "netdoc" => Some("doc"),
        _ => None,
    }
}

fn ext_for_kind(kind: &str) -> Result<&'static str, String> {
    match kind {
        "deck" => Ok("netdeck"),
        "block" => Ok("netblock"),
        "doc" => Ok("netdoc"),
        other => Err(format!("Unknown project kind: {other}")),
    }
}

fn modified_ms(meta: &fs::Metadata) -> u64 {
    meta.modified()
        .ok()
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_millis() as u64)
        .unwrap_or_else(now_ms)
}

fn created_ms(meta: &fs::Metadata) -> u64 {
    meta.created()
        .ok()
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_millis() as u64)
        .unwrap_or_else(|| modified_ms(meta))
}

fn rel_path_string(path: &Path, vault: &Path) -> String {
    path.strip_prefix(vault)
        .map(|p| p.to_string_lossy().replace('\\', "/"))
        .unwrap_or_else(|_| path.to_string_lossy().replace('\\', "/"))
}

fn entry_for(path: &Path, vault: &Path) -> Result<FileEntry, String> {
    let meta = fs::metadata(path).map_err(|e| format!("Could not read file info: {e}"))?;
    let file_name = path
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_default();
    let name = path
        .file_stem()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_else(|| file_name.clone());
    let ext = path
        .extension()
        .map(|e| e.to_string_lossy().to_lowercase())
        .unwrap_or_default();
    let kind = kind_for_ext(&ext).ok_or("Unsupported file type")?;
    Ok(FileEntry {
        path: path.to_string_lossy().to_string(),
        rel_path: rel_path_string(path, vault),
        name,
        file_name,
        kind: kind.to_string(),
        modified: modified_ms(&meta),
        created: created_ms(&meta),
        size: meta.len(),
    })
}

fn vault_root(state: &State<'_, VaultState>) -> Result<PathBuf, String> {
    let guard = state.0.lock().map_err(|_| "Vault state is unavailable")?;
    guard
        .clone()
        .ok_or_else(|| "No vault has been selected yet".to_string())
}

fn resolve_in_vault(state: &State<'_, VaultState>, raw: &str) -> Result<PathBuf, String> {
    let vault = vault_root(state)?;
    let vault_canon = fs::canonicalize(&vault).map_err(|_| "The vault folder is missing")?;
    let candidate = PathBuf::from(raw);
    let parent = candidate.parent().ok_or("Invalid path")?;
    let parent_canon = fs::canonicalize(parent).map_err(|_| "Folder not found")?;
    if !parent_canon.starts_with(&vault_canon) {
        return Err("That path is outside the current vault".into());
    }
    let file_name = candidate.file_name().ok_or("Invalid path")?;
    let resolved = parent_canon.join(file_name);
    if resolved.exists() {
        let canon = fs::canonicalize(&resolved).map_err(|_| "File not found")?;
        if !canon.starts_with(&vault_canon) {
            return Err("That path is outside the current vault".into());
        }
    }
    Ok(resolved)
}

fn sanitize_stem(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    for ch in input.trim().chars() {
        if ch.is_control() || matches!(ch, '<' | '>' | ':' | '"' | '/' | '\\' | '|' | '?' | '*') {
            out.push('-');
        } else {
            out.push(ch);
        }
    }
    let collapsed: String = out.split_whitespace().collect::<Vec<_>>().join(" ");
    let trimmed = collapsed.trim_matches(|c| c == '.' || c == ' ' || c == '-');
    let mut stem: String = trimmed.chars().take(80).collect();
    if stem.trim().is_empty() {
        stem = "Untitled".to_string();
    }
    let upper = stem.to_uppercase();
    let reserved = [
        "CON", "PRN", "AUX", "NUL", "COM1", "COM2", "COM3", "COM4", "COM5", "COM6", "COM7", "COM8",
        "COM9", "LPT1", "LPT2", "LPT3", "LPT4", "LPT5", "LPT6", "LPT7", "LPT8", "LPT9",
    ];
    if reserved.contains(&upper.as_str()) {
        stem = format!("_{stem}");
    }
    stem
}

fn unique_path(dir: &Path, stem: &str, ext: &str) -> PathBuf {
    let mut candidate = dir.join(format!("{stem}.{ext}"));
    let mut index = 2;
    while candidate.exists() {
        candidate = dir.join(format!("{stem} {index}.{ext}"));
        index += 1;
    }
    candidate
}

fn collect_files(dir: &Path, vault: &Path, out: &mut Vec<FileEntry>, depth: usize) {
    if depth > 6 {
        return;
    }
    let Ok(entries) = fs::read_dir(dir) else {
        return;
    };
    for entry in entries.flatten() {
        let path = entry.path();
        let Ok(file_type) = entry.file_type() else {
            continue;
        };
        if file_type.is_symlink() {
            continue;
        }
        if file_type.is_dir() {
            let name = entry.file_name().to_string_lossy().to_string();
            if name.starts_with('.')
                || name.eq_ignore_ascii_case("node_modules")
                || name.eq_ignore_ascii_case("target")
            {
                continue;
            }
            collect_files(&path, vault, out, depth + 1);
            continue;
        }
        let ext = path
            .extension()
            .map(|e| e.to_string_lossy().to_lowercase())
            .unwrap_or_default();
        if kind_for_ext(&ext).is_none() {
            continue;
        }
        if let Ok(entry) = entry_for(&path, vault) {
            out.push(entry);
        }
    }
}

fn vault_info(path: &Path) -> VaultInfo {
    let name = path
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .filter(|n| !n.is_empty())
        .unwrap_or_else(|| path.to_string_lossy().to_string());
    VaultInfo {
        name,
        path: path.to_string_lossy().to_string(),
    }
}

fn activate_vault(
    app: &AppHandle,
    state: &State<'_, VaultState>,
    raw: &str,
) -> Result<VaultInfo, String> {
    let path = PathBuf::from(raw);
    if !path.is_dir() {
        return Err("Please choose a folder that exists".into());
    }
    let canonical = fs::canonicalize(&path).map_err(|_| "Could not open that folder")?;
    let marker = canonical.join(MARKER_DIR);
    fs::create_dir_all(&marker).map_err(|e| format!("Could not prepare the vault: {e}"))?;
    {
        let mut guard = state.0.lock().map_err(|_| "Vault state is unavailable")?;
        *guard = Some(canonical.clone());
    }
    let mut settings = read_settings(app);
    settings.vault_path = Some(canonical.to_string_lossy().to_string());
    write_settings(app, &settings)?;
    Ok(vault_info(&canonical))
}

pub fn restore_vault(app: &AppHandle) {
    let mut settings = read_settings(app);
    if let Some(raw) = settings.vault_path.clone() {
        let path = PathBuf::from(&raw);
        if path.is_dir() {
            let state = app.state::<VaultState>();
            if let Ok(mut guard) = state.0.lock() {
                *guard = Some(path);
            }
            return;
        }
        settings.vault_path = None;
        let _ = write_settings(app, &settings);
    }
}

#[tauri::command]
pub fn get_settings(app: AppHandle) -> Settings {
    read_settings(&app)
}

#[tauri::command]
pub fn set_appearance(app: AppHandle, value: String) -> Result<(), String> {
    let mut settings = read_settings(&app);
    let next = match value.as_str() {
        "light" | "dark" | "system" => value,
        _ => "light".to_string(),
    };
    settings.appearance = next;
    write_settings(&app, &settings)
}

#[tauri::command]
pub fn set_vault(
    app: AppHandle,
    state: State<'_, VaultState>,
    path: String,
) -> Result<VaultInfo, String> {
    activate_vault(&app, &state, &path)
}

#[tauri::command]
pub fn get_vault(state: State<'_, VaultState>) -> Option<VaultInfo> {
    let guard = state.0.lock().ok()?;
    guard.as_ref().map(|path| vault_info(path))
}

#[tauri::command]
pub fn forget_vault(app: AppHandle, state: State<'_, VaultState>) -> Result<(), String> {
    {
        let mut guard = state.0.lock().map_err(|_| "Vault state is unavailable")?;
        *guard = None;
    }
    let mut settings = read_settings(&app);
    settings.vault_path = None;
    write_settings(&app, &settings)
}

#[tauri::command]
pub fn list_files(state: State<'_, VaultState>) -> Result<Vec<FileEntry>, String> {
    let vault = vault_root(&state)?;
    if !vault.is_dir() {
        return Err("The vault folder is missing".into());
    }
    let mut files = Vec::new();
    collect_files(&vault, &vault, &mut files, 0);
    files.sort_by(|a, b| b.modified.cmp(&a.modified));
    Ok(files)
}

#[tauri::command]
pub fn read_project(state: State<'_, VaultState>, path: String) -> Result<String, String> {
    let resolved = resolve_in_vault(&state, &path)?;
    let meta = fs::metadata(&resolved).map_err(|_| "File not found")?;
    if meta.len() > MAX_TEXT_BYTES {
        return Err("This file is too large to open".into());
    }
    fs::read_to_string(&resolved).map_err(|e| format!("Could not read file: {e}"))
}

#[tauri::command(rename_all = "camelCase")]
pub fn write_project(
    state: State<'_, VaultState>,
    path: String,
    contents: String,
) -> Result<FileEntry, String> {
    if contents.len() as u64 > MAX_TEXT_BYTES {
        return Err("This project is too large to save".into());
    }
    let resolved = resolve_in_vault(&state, &path)?;
    let ext = resolved
        .extension()
        .map(|e| e.to_string_lossy().to_lowercase())
        .unwrap_or_default();
    if kind_for_ext(&ext).is_none() {
        return Err("Unsupported file type".into());
    }
    atomic_write(&resolved, contents.as_bytes())?;
    let vault = vault_root(&state)?;
    entry_for(&resolved, &vault)
}

#[tauri::command]
pub fn create_project(
    state: State<'_, VaultState>,
    name: String,
    kind: String,
    contents: String,
) -> Result<FileEntry, String> {
    let vault = vault_root(&state)?;
    let ext = ext_for_kind(&kind)?;
    let stem = sanitize_stem(&name);
    let path = unique_path(&vault, &stem, ext);
    atomic_write(&path, contents.as_bytes())?;
    entry_for(&path, &vault)
}

#[tauri::command(rename_all = "camelCase")]
pub fn rename_project(
    state: State<'_, VaultState>,
    path: String,
    new_name: String,
) -> Result<FileEntry, String> {
    let resolved = resolve_in_vault(&state, &path)?;
    let vault = vault_root(&state)?;
    let ext = resolved
        .extension()
        .map(|e| e.to_string_lossy().to_lowercase())
        .ok_or("Unsupported file type")?
        .to_string();
    if kind_for_ext(&ext).is_none() {
        return Err("Unsupported file type".into());
    }
    let stem = sanitize_stem(&new_name);
    let parent = resolved.parent().ok_or("Invalid path")?;
    let target = parent.join(format!("{stem}.{ext}"));
    if target == resolved {
        return entry_for(&resolved, &vault);
    }
    let final_path = if target.exists() {
        unique_path(parent, &stem, &ext)
    } else {
        target
    };
    fs::rename(&resolved, &final_path).map_err(|e| format!("Could not rename file: {e}"))?;
    entry_for(&final_path, &vault)
}

#[tauri::command]
pub fn delete_project(state: State<'_, VaultState>, path: String) -> Result<(), String> {
    let resolved = resolve_in_vault(&state, &path)?;
    if !resolved.is_file() {
        return Err("File not found".into());
    }
    let vault = vault_root(&state)?;
    let trash = vault.join(MARKER_DIR).join("trash");
    fs::create_dir_all(&trash).map_err(|e| format!("Could not prepare the trash: {e}"))?;
    let file_name = resolved
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_else(|| "file".to_string());
    let target = trash.join(format!("{}-{file_name}", now_ms()));
    fs::rename(&resolved, target).map_err(|e| format!("Could not move file to the trash: {e}"))
}

#[tauri::command(rename_all = "camelCase")]
pub fn read_external_text(path: String) -> Result<ExternalFile, String> {
    let resolved = PathBuf::from(&path);
    let ext = resolved
        .extension()
        .map(|e| e.to_string_lossy().to_lowercase())
        .unwrap_or_default();
    if kind_for_ext(&ext).is_none() {
        return Err("Netral can only open .netdeck, .netblock and .netdoc files".into());
    }
    let meta = fs::metadata(&resolved).map_err(|_| "File not found")?;
    if meta.len() > MAX_TEXT_BYTES {
        return Err("This file is too large to open".into());
    }
    let contents =
        fs::read_to_string(&resolved).map_err(|e| format!("Could not read file: {e}"))?;
    let name = resolved
        .file_stem()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_else(|| "Untitled".to_string());
    Ok(ExternalFile {
        name,
        path: resolved.to_string_lossy().to_string(),
        contents,
    })
}

#[tauri::command(rename_all = "camelCase")]
pub fn read_image_data_url(path: String) -> Result<String, String> {
    let resolved = PathBuf::from(&path);
    let ext = resolved
        .extension()
        .map(|e| e.to_string_lossy().to_lowercase())
        .unwrap_or_default();
    if !IMAGE_EXTS.contains(&ext.as_str()) {
        return Err("That file is not an image Netral can use".into());
    }
    let meta = fs::metadata(&resolved).map_err(|_| "Image not found")?;
    if meta.len() > MAX_IMAGE_BYTES {
        return Err("This image is too large (32 MB max)".into());
    }
    let bytes = fs::read(&resolved).map_err(|e| format!("Could not read image: {e}"))?;
    let mime = match ext.as_str() {
        "svg" => "image/svg+xml",
        "jpg" | "jpeg" => "image/jpeg",
        "png" => "image/png",
        "gif" => "image/gif",
        "webp" => "image/webp",
        "avif" => "image/avif",
        _ => "application/octet-stream",
    };
    let encoded = base64::engine::general_purpose::STANDARD.encode(bytes);
    Ok(format!("data:{mime};base64,{encoded}"))
}

#[tauri::command(rename_all = "camelCase")]
pub fn write_export(path: String, contents: String) -> Result<(), String> {
    if contents.len() as u64 > MAX_EXPORT_BYTES {
        return Err("This export is too large to save".into());
    }
    atomic_write(Path::new(&path), contents.as_bytes())
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExportFile {
    pub path: String,
    pub contents: String,
    pub encoding: String,
}

fn safe_relative_path(raw: &str) -> Result<PathBuf, String> {
    let path = Path::new(raw);
    if path.is_absolute() {
        return Err("Invalid export path".into());
    }
    let mut output = PathBuf::new();
    for component in path.components() {
        match component {
            std::path::Component::Normal(part) => output.push(part),
            std::path::Component::CurDir => {}
            _ => return Err("Invalid export path".into()),
        }
    }
    if output.as_os_str().is_empty() {
        return Err("Invalid export path".into());
    }
    Ok(output)
}

fn sanitize_export_name(name: &str) -> String {
    let cleaned: String = name
        .chars()
        .map(|c| match c {
            '/' | '\\' | ':' | '*' | '?' | '"' | '<' | '>' | '|' => '-',
            _ => c,
        })
        .collect();
    let trimmed = cleaned.trim().trim_end_matches('.').to_string();
    if trimmed.is_empty() {
        "Netral export".to_string()
    } else {
        trimmed
    }
}

#[tauri::command(rename_all = "camelCase")]
pub fn write_export_bundle(
    parent: String,
    name: String,
    files: Vec<ExportFile>,
) -> Result<String, String> {
    let parent_path = PathBuf::from(&parent);
    if !parent_path.is_dir() {
        return Err("Choose an existing folder for the export".into());
    }

    let base = sanitize_export_name(&name);
    let mut folder = parent_path.join(&base);
    let mut index = 2;
    while folder.exists() {
        folder = parent_path.join(format!("{base} {index}"));
        index += 1;
        if index > 999 {
            return Err("Could not find a free folder name".into());
        }
    }
    fs::create_dir_all(&folder).map_err(|e| format!("Could not create the export folder: {e}"))?;

    for file in files {
        let relative = safe_relative_path(&file.path)?;
        let destination = folder.join(relative);
        if let Some(parent_dir) = destination.parent() {
            fs::create_dir_all(parent_dir)
                .map_err(|e| format!("Could not create a folder: {e}"))?;
        }
        let bytes = if file.encoding == "base64" {
            base64::engine::general_purpose::STANDARD
                .decode(file.contents.as_bytes())
                .map_err(|_| "Invalid base64 in export".to_string())?
        } else {
            file.contents.into_bytes()
        };
        if bytes.len() as u64 > MAX_EXPORT_BYTES {
            return Err("An exported file is too large".into());
        }
        fs::write(&destination, bytes).map_err(|e| format!("Could not write export file: {e}"))?;
    }

    Ok(folder.to_string_lossy().to_string())
}

/// Opens a file with the system default application. Called only with paths the
/// user explicitly picked (exports) or files inside the vault.
#[tauri::command]
pub fn open_path(app: AppHandle, path: String) -> Result<(), String> {
    use tauri_plugin_opener::OpenerExt;
    app.opener()
        .open_path(path, None::<String>)
        .map_err(|e| format!("Could not open that file: {e}"))
}
