// icon.swift <picture> <out.png>: rounds the picture into a Mac icon.
import AppKit
let a = CommandLine.arguments, src = NSImage(contentsOfFile: a[1])!, S = 1024.0
let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: 1024, pixelsHigh: 1024, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep); let r = NSRect(x: 100, y: 100, width: S - 200, height: S - 200), p = NSBezierPath(roundedRect: r, xRadius: 185, yRadius: 185); p.addClip(); src.draw(in: r)
NSColor(red: 0.89, green: 0.69, blue: 0.38, alpha: 0.75).setStroke(); p.lineWidth = 14; p.stroke(); try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: a[2]))
