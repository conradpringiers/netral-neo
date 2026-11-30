mod vault;

use vault::VaultState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .manage(VaultState::default())
        .setup(|app| {
            vault::restore_vault(app.handle());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            vault::get_settings,
            vault::set_appearance,
            vault::set_vault,
            vault::get_vault,
            vault::forget_vault,
            vault::list_files,
            vault::read_project,
            vault::write_project,
            vault::create_project,
            vault::rename_project,
            vault::delete_project,
            vault::read_external_text,
            vault::read_image_data_url,
            vault::write_export,
            vault::write_export_bundle,
            vault::open_path,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Netral");
}
