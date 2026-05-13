import logging, time, re
from pathlib import Path
import httpx
from fastapi import HTTPException, UploadFile, status
from app.core.config import settings
from app.schemas.voice import ParsedCommand, VoiceTranscriptOut

logger = logging.getLogger(__name__)

# Vietnamese command patterns
COMMAND_PATTERNS = {
    "pump_on":  ["BẬT MÁY BƠM", "MỞ MÁY BƠM", "TƯỚI CÂY", "BẬT BƠM", "MỞ BƠM"],
    "pump_off": ["TẮT MÁY BƠM", "ĐÓNG MÁY BƠM", "DỪNG TƯỚI", "TẮT BƠM", "NGỪNG TƯỚI"],
    "led_on":   ["BẬT ĐÈN", "MỞ ĐÈN", "BẬT LED", "BẬT LÉT", "BẬT LÉC", "BẬT NÉT", "MỞ LED", "MỞ LÉT", "MỞ LÉC", "MỞ NÉT"],
    "led_off":  ["TẮT ĐÈN", "ĐÓNG ĐÈN", "TẮT LED", "TẮT LÉT", "TẮT LÉC", "TẮT NÉT", "ĐÓNG LED", "ĐÓNG LÉT", "ĐÓNG LÉC", "ĐÓNG NÉT"],
}

class VoiceService:
    async def transcribe_audio(self, audio_file: UploadFile) -> VoiceTranscriptOut:
        content = await audio_file.read()
        start = time.time()
        result = await self._call_asr(audio_file.filename or "audio.wav", content)
        transcript = result["text"]
        inference_ms = result.get("inference_time_ms", int((time.time()-start)*1000))
        commands = self._parse_commands(transcript)
        return VoiceTranscriptOut(
            transcript=transcript, commands=commands, inference_time_ms=inference_ms
        )

    async def _call_asr(self, filename: str, content: bytes) -> dict:
        url = f"{settings.ai_voice_url}/transcribe"
        try:
            async with httpx.AsyncClient() as client:
                resp = await client.post(
                    url, files={"file": (filename, content, "audio/wav")}, timeout=30.0
                )
                resp.raise_for_status()
                return resp.json()
        except httpx.HTTPError as exc:
            logger.error("Voice ASR service call failed: %s", exc)
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Voice recognition service unavailable.",
            ) from exc

    def _parse_commands(self, transcript: str) -> list[ParsedCommand]:
        text = transcript.upper().strip()
        
        # Kiểm tra lệnh tác động nhiều thiết bị cùng lúc
        if any(p in text for p in ["TẮT TẤT CẢ", "TẮT HẾT", "TẮT MỌI THIẾT BỊ", "ĐI NGỦ", "NGẮT ĐIỆN"]):
            return [
                ParsedCommand(device_type="pump", action="off", value="0"),
                ParsedCommand(device_type="led", action="off", value="0"),
                ParsedCommand(device_type="servo", action="set", value="0"),
            ]
            
        if any(p in text for p in ["BẬT TẤT CẢ", "BẬT HẾT", "BẬT MỌI THIẾT BỊ", "CHĂM SÓC TOÀN DIỆN"]):
            return [
                ParsedCommand(device_type="pump", action="on", value="1"),
                ParsedCommand(device_type="led", action="on", value="1"),
                ParsedCommand(device_type="servo", action="set", value="90"),
            ]

        commands = []
        for key, patterns in COMMAND_PATTERNS.items():
            for pattern in patterns:
                if pattern in text:
                    device, action = key.rsplit("_", 1)
                    commands.append(ParsedCommand(
                        device_type=device, action=action, value="1" if action=="on" else "0"
                    ))
                    break
        # Xử lý các trường hợp nhận diện từ tiếng Anh "Servo" bị phiên âm tiếng Việt
        # Ví dụ: "SƠ VÔ", "SẸC VÔ", "XẸC VÔ", "XƠ VÔ"
        m = re.search(r'(SERVO|SƠ VÔ|SẸC VÔ|XẸC VÔ|XƠ VÔ|XE VÔ|SÊ VÔ|SẾ VÔ|SAI VÔ)\s*(.*)', text)
        if m:
            angle_str = m.group(2)
            angle = self._parse_vietnamese_number(angle_str)
            commands.append(ParsedCommand(device_type="servo", action="set", value=angle))
        return commands

    def _parse_vietnamese_number(self, text: str) -> str:
        text = text.replace("ĐỘ", "").strip()
        
        # Nếu đã là số thì trả về luôn
        digits = re.search(r'\d+', text)
        if digits:
            return digits.group(0)

        # Chuyển đổi chữ tiếng Việt sang số (từ 0 đến 999)
        words = text.split()
        total = 0
        current = 0
        val_map = {
            "KHÔNG": 0, "MỘT": 1, "MỐT": 1, "HAI": 2, "BA": 3, "BỐN": 4, 
            "NĂM": 5, "LĂM": 5, "NHĂM": 5, "SÁU": 6, "BẢY": 7, "TÁM": 8, "CHÍN": 9
        }
        
        for word in words:
            if word in val_map:
                current = val_map[word]
            elif word == "MƯỜI":
                if current == 0: 
                    current = 1
                total += current * 10
                current = 0
            elif word == "MƯƠI":
                total += current * 10
                current = 0
            elif word == "TRĂM":
                total += current * 100
                current = 0
        total += current
        return str(total)
