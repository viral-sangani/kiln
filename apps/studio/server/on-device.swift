// The question is data on stdin. No board content is interpreted as code.
import Foundation
import FoundationModels

guard SystemLanguageModel.default.isAvailable else { exit(1) }
if CommandLine.arguments.contains("--check") { exit(0) }

struct Prompt: Decodable {
    let instructions: String
    let input: String
}
let prompt = try JSONDecoder().decode(Prompt.self, from: FileHandle.standardInput.readDataToEndOfFile())
let session = LanguageModelSession(instructions: prompt.instructions)
do {
    let answer = try await session.respond(to: prompt.input)
    print(answer.content)
} catch {
    exit(1)
}
