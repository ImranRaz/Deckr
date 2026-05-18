import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers

let args = CommandLine.arguments
if args.count < 3 {
    fputs("usage: render_pdf_pages input.pdf output-dir [width]\n", stderr)
    exit(2)
}

let inputURL = URL(fileURLWithPath: args[1]) as CFURL
let outputURL = URL(fileURLWithPath: args[2], isDirectory: true)
let targetWidth = args.count >= 4 ? (Int(args[3]) ?? 1600) : 1600

try FileManager.default.createDirectory(at: outputURL, withIntermediateDirectories: true)

guard let document = CGPDFDocument(inputURL) else {
    fputs("Could not open PDF\n", stderr)
    exit(1)
}

let colorSpace = CGColorSpaceCreateDeviceRGB()
let bitmapInfo = CGImageAlphaInfo.premultipliedLast.rawValue

for index in 1...document.numberOfPages {
    guard let page = document.page(at: index) else { continue }
    let box = page.getBoxRect(.mediaBox)
    let scale = CGFloat(targetWidth) / box.width
    let width = Int((box.width * scale).rounded())
    let height = Int((box.height * scale).rounded())

    guard let context = CGContext(
        data: nil,
        width: width,
        height: height,
        bitsPerComponent: 8,
        bytesPerRow: 0,
        space: colorSpace,
        bitmapInfo: bitmapInfo
    ) else {
        continue
    }

    context.setFillColor(CGColor(red: 1, green: 1, blue: 1, alpha: 1))
    context.fill(CGRect(x: 0, y: 0, width: width, height: height))
    context.saveGState()
    context.scaleBy(x: scale, y: scale)
    context.drawPDFPage(page)
    context.restoreGState()

    guard let image = context.makeImage() else { continue }
    let output = outputURL.appendingPathComponent(String(format: "slide-%03d.png", index))
    guard let destination = CGImageDestinationCreateWithURL(
        output as CFURL,
        UTType.png.identifier as CFString,
        1,
        nil
    ) else {
        continue
    }
    CGImageDestinationAddImage(destination, image, nil)
    if CGImageDestinationFinalize(destination) {
        print(output.path)
    }
}
