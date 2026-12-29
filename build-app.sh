#!/bin/zsh
# Makes "Blood Gambit.app" for Apple and Intel Macs, plus a zip to send to friends.
set -e; cd "$(dirname "$0")"; ./build.py; T=$(mktemp -d); A="$T/Blood Gambit.app"; mkdir -p "$A/Contents/MacOS" "$A/Contents/Resources"
for x in arm64 x86_64; do swiftc -O -swift-version 5 -target $x-apple-macos13.3 app/main.swift -o $T/$x & done; wait
lipo -create $T/arm64 $T/x86_64 -output "$A/Contents/MacOS/BloodGambit"; cp "Blood Gambit.html" "$A/Contents/Resources/game.html"
I=$T/i.iconset; mkdir $I; for s in 16 32 128 256 512; do sips -z $s $s app/icon.png --out $I/icon_${s}x$s.png >/dev/null; sips -z $((s*2)) $((s*2)) app/icon.png --out $I/icon_${s}x$s@2x.png >/dev/null; done; iconutil -c icns $I -o "$A/Contents/Resources/icon.icns"
cat > "$A/Contents/Info.plist" <<P
<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict>
<key>CFBundleName</key><string>Blood Gambit</string><key>CFBundleDisplayName</key><string>Blood Gambit</string><key>CFBundleIdentifier</key><string>local.bloodgambit.game</string><key>CFBundleExecutable</key><string>BloodGambit</string><key>CFBundleIconFile</key><string>icon</string><key>CFBundlePackageType</key><string>APPL</string><key>CFBundleShortVersionString</key><string>0.1</string><key>CFBundleVersion</key><string>1</string><key>LSMinimumSystemVersion</key><string>13.3</string><key>LSApplicationCategoryType</key><string>public.app-category.games</string><key>NSHighResolutionCapable</key><true/><key>NSPrincipalClass</key><string>NSApplication</string>
</dict></plist>
P
codesign --force --sign - "$A"; mkdir -p build; rm -rf "build/Blood Gambit.app" "build/Blood Gambit.zip"; ditto "$A" "build/Blood Gambit.app"; ditto -c -k --keepParent "$A" "build/Blood Gambit.zip"; rm -rf "$T"; ls -la build
