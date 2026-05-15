from pydantic import BaseModel

class ParsedCommand(BaseModel):
    device_type: str       # "pump" | "led" | "servo"
    action: str            # "on" | "off" | "set"
    value: str | None = None

class VoiceTranscriptOut(BaseModel):
    transcript: str
    commands: list[ParsedCommand]
    inference_time_ms: int

class VoiceCommandResult(BaseModel):
    transcript: str
    commands_executed: list[dict]
    inference_time_ms: int
