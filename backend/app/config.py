import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

MODEL_PATHS = {
    "cnn": os.path.join(BASE_DIR, "models/cnn_model.h5"),
    "svm": os.path.join(BASE_DIR, "models/svm.pkl"),
    "rf": os.path.join(BASE_DIR, "models/rf.pkl"),
    "lr": os.path.join(BASE_DIR, "models/lr.pkl"),
}