// Makes a mask of the model in a photo with Apple Vision. It works offline and needs macOS 14 or later.
// Usage: swift foreground-mask.swift <input image> <output mask.png>
import CoreImage
import Foundation
import Vision

let args = CommandLine.arguments
guard args.count == 3 else {
    print("Usage: swift foreground-mask.swift <input image> <output mask.png>")
    exit(1)
}

let handler = VNImageRequestHandler(url: URL(fileURLWithPath: args[1]))
let request = VNGenerateForegroundInstanceMaskRequest()
try handler.perform([request])
guard let result = request.results?.first else {
    print("No model found in \(args[1])")
    exit(1)
}
let mask = try result.generateScaledMaskForImage(forInstances: result.allInstances, from: handler)
try CIContext().writePNGRepresentation(
    of: CIImage(cvPixelBuffer: mask),
    to: URL(fileURLWithPath: args[2]),
    format: .L8,
    colorSpace: CGColorSpace(name: CGColorSpace.linearGray)!
)
