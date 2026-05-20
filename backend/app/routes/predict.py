from fastapi import APIRouter, UploadFile, File, Form
from app.utils.preprocess import preprocess_image
from app.services.prediction_service import predict_model

router = APIRouter()

@router.post("/predict")
async def predict(
    file: UploadFile = File(...),
    model: str = Form(...)
):
    try:
        # ---------------- READ IMAGE ----------------
        image_bytes = await file.read()
        image = preprocess_image(image_bytes)

        # ---------------- PREDICT USING SELECTED MODEL ----------------
        result = predict_model(image, model)

        return result

    except Exception as e:
        return {
            "error": str(e)
        }
        