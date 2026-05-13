from fastapi import APIRouter, File, UploadFile
from app.api.deps import CurrentUserDep, DBSessionDep
from app.schemas.voice import VoiceTranscriptOut, VoiceCommandResult
from app.services.voice_service import VoiceService
from app.services.command_service import CommandService

router = APIRouter()

@router.post("/transcribe", response_model=VoiceTranscriptOut)
async def transcribe_audio(
    current_user: CurrentUserDep,
    file: UploadFile = File(...),
) -> VoiceTranscriptOut:
    """Upload audio → Vietnamese ASR transcript + parsed commands."""
    service = VoiceService()
    return await service.transcribe_audio(file)

@router.post("/command", response_model=VoiceCommandResult)
async def execute_voice_command(
    db: DBSessionDep,
    current_user: CurrentUserDep,
    file: UploadFile = File(...),
) -> VoiceCommandResult:
    """Upload audio → transcribe → parse → execute device commands."""
    voice_svc = VoiceService()
    result = await voice_svc.transcribe_audio(file)
    
    cmd_svc = CommandService(db)
    executed = []
    for cmd in result.commands:
        try:
            # Map device_type → device_id via DB lookup
            cmd_result = await cmd_svc.send_command_by_type(
                device_type=cmd.device_type,
                command_value=cmd.value or ("1" if cmd.action == "on" else "0"),
                user_id=current_user.id,
            )
            executed.append({"device": cmd.device_type, "action": cmd.action, "value": cmd.value, "status": "sent"})
        except Exception as e:
            executed.append({"device": cmd.device_type, "action": cmd.action, "value": cmd.value, "status": f"error: {e}"})
    
    return VoiceCommandResult(
        transcript=result.transcript,
        commands_executed=executed,
        inference_time_ms=result.inference_time_ms,
    )
