"""Source preview: explicit, host-scoped local layout preference, no content."""
import json
from pathlib import Path
from PySide6.QtCore import QObject, QSaveFile, QIODevice, Slot

def valid_ratio(value):
    return type(value) in (int, float) and 30 <= value <= 55 and int(value) == value

class ContinuumStore(QObject):
    """Host supplies a dedicated file in an existing trusted private directory."""
    def __init__(self, path, parent=None):
        super().__init__(parent)
        self.path = Path(path)
        if not self.path.is_absolute():
            raise ValueError("An absolute host-owned preference path is required")

    @Slot(result="QVariantMap")
    def read(self):
        def fallback(status):
            return {"status": status, "ratio": 40}
        try:
            with self.path.open("rb") as source:
                raw = source.read(97)
        except FileNotFoundError:
            return fallback("empty")
        except OSError:
            return fallback("unavailable")
        if len(raw) > 96:
            return fallback("invalid")
        try:
            data = json.loads(raw.decode("utf-8"))
        except (ValueError, UnicodeError):
            return fallback("invalid")
        if (type(data) is not dict or set(data) != {"version", "ratio"}
                or type(data["version"]) is not int or data["version"] != 1
                or not valid_ratio(data["ratio"])):
            return fallback("invalid")
        return {"status": "restored", "ratio": int(data["ratio"])}

    @Slot("QVariant", result=str)
    def save(self, ratio):
        if not valid_ratio(ratio):
            return "invalid"
        raw = json.dumps({"version": 1, "ratio": int(ratio)}, separators=(",", ":")).encode()
        target = QSaveFile(str(self.path))
        target.setDirectWriteFallback(False)
        if not target.open(QIODevice.OpenModeFlag.WriteOnly):
            return "unavailable"
        if target.write(raw) != len(raw):
            target.cancelWriting()
            return "unavailable"
        if not target.commit():
            return "unavailable"
        return "saved" if self.read() == {"status": "restored", "ratio": int(ratio)} else "unavailable"

    @Slot(result=str)
    def forget(self):
        try:
            self.path.unlink(missing_ok=True)
        except OSError:
            return "unavailable"
        return "forgotten" if self.read()["status"] == "empty" else "unavailable"
