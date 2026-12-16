import io
from pathlib import Path

import pymupdf
from PIL import Image

ALLOWED_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg"}
ALLOWED_MIME = {
    ".pdf": {"application/pdf"},
    ".png": {"image/png"},
    ".jpg": {"image/jpeg"},
    ".jpeg": {"image/jpeg"},
}


def extract_text(file_storage):
    filename = Path(file_storage.filename or "").name
    extension = Path(filename).suffix.lower()
    if extension not in ALLOWED_EXTENSIONS:
        raise ValueError("Upload a PDF, PNG, JPG, or JPEG file.")
    if file_storage.mimetype not in ALLOWED_MIME[extension]:
        raise ValueError("The file extension and content type do not match.")
    content = file_storage.read()
    if not content:
        raise ValueError("The uploaded file is empty.")
    if extension == ".pdf":
        try:
            with pymupdf.open(stream=content, filetype="pdf") as document:
                text = "\n".join(page.get_text() for page in document)
        except Exception as error:
            raise ValueError("The PDF could not be read.") from error
        if not text.strip():
            raise ValueError(
                "This PDF has no selectable text. Scanned-PDF OCR is not configured."
            )
        return text[:100000], "PyMuPDF"
    try:
        import pytesseract

        text = pytesseract.image_to_string(Image.open(io.BytesIO(content)))
    except ImportError as error:
        raise RuntimeError("Image OCR is unavailable; install pytesseract and Tesseract OCR.") from error
    except Exception as error:
        raise RuntimeError(
            "Image OCR could not run. Confirm Tesseract OCR is installed and configured."
        ) from error
    if not text.strip():
        raise ValueError("No readable text was found in the image.")
    return text[:100000], "Tesseract OCR"

