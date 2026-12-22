Unicode true
!include "MUI2.nsh"
!define APP "ObsidianLauncher"
!define UN "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APP}"
Name "${APP}"
OutFile "..\dist\ObsidianLauncher-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\${APP}"
InstallDirRegKey HKCU "Software\${APP}" "Dir"
RequestExecutionLevel user
SetCompressor /SOLID lzma
!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\${APP}.exe"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "French"
Section
  ; Remplace l'ancienne version d'OL.
  SetOutPath "$INSTDIR"
  Delete "$INSTDIR\${APP}.exe"
  IfFileExists "$INSTDIR\${APP}.exe" 0 +3
    MessageBox MB_ICONSTOP "Ferme ObsidianLauncher, puis relance l'installation."
    Abort
  File /r "..\dist\win-unpacked\*.*"
  WriteUninstaller "$INSTDIR\Desinstaller.exe"
  CreateShortcut "$SMPROGRAMS\${APP}.lnk" "$INSTDIR\${APP}.exe"
  CreateShortcut "$DESKTOP\${APP}.lnk" "$INSTDIR\${APP}.exe"
  WriteRegStr HKCU "Software\${APP}" "Dir" "$INSTDIR"
  WriteRegStr HKCU "${UN}" "DisplayName" "${APP}"
  WriteRegStr HKCU "${UN}" "DisplayVersion" "1.2.0"
  WriteRegStr HKCU "${UN}" "DisplayIcon" "$INSTDIR\${APP}.exe"
  WriteRegStr HKCU "${UN}" "UninstallString" '"$INSTDIR\Desinstaller.exe"'
SectionEnd
Section "Uninstall"
  ; Les trophées, réglages et outils (dans AppData) sont gardés.
  RMDir /r "$INSTDIR\resources"
  RMDir /r "$INSTDIR\locales"
  Delete "$INSTDIR\*.*"
  RMDir "$INSTDIR"
  Delete "$SMPROGRAMS\${APP}.lnk"
  Delete "$DESKTOP\${APP}.lnk"
  DeleteRegKey HKCU "${UN}"
  DeleteRegKey HKCU "Software\${APP}"
SectionEnd
