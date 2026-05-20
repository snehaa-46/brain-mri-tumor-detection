import os
import cv2
import numpy as np
import joblib
import json

from tensorflow.keras import layers, models
from sklearn.model_selection import train_test_split

from sklearn.svm import SVC
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA

# ---------------- CONFIG ----------------
DATASET_PATH = "../dataset"
IMG_SIZE = 128

CLASSES = ["glioma", "meningioma", "pituitary", "healthy"]

# ---------------- LOAD DATA ----------------
X, y = [], []

print("Loading dataset...")

for label in CLASSES:
    path = os.path.join(DATASET_PATH, label)
    class_num = CLASSES.index(label)

    for img_name in os.listdir(path):
        try:
            img = cv2.imread(os.path.join(path, img_name))
            img = cv2.resize(img, (IMG_SIZE, IMG_SIZE))
            X.append(img)
            y.append(class_num)
        except:
            continue

X = np.array(X) / 255.0
y = np.array(y)

print("Dataset Loaded:", X.shape)

# ---------------- SPLIT ----------------
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

# =========================================================
# 🔥 CNN MODEL (FOR COMPARISON ONLY)
# =========================================================
cnn_model = models.Sequential([
    layers.Input(shape=(IMG_SIZE, IMG_SIZE, 3)),
    layers.Conv2D(32, (3,3), activation='relu'),
    layers.MaxPooling2D(),
    layers.Conv2D(64, (3,3), activation='relu'),
    layers.MaxPooling2D(),
    layers.Flatten(),
    layers.Dense(128, activation='relu'),
    layers.Dense(4, activation='softmax')
])

cnn_model.compile(
    optimizer='adam',
    loss='sparse_categorical_crossentropy',
    metrics=['accuracy']
)

cnn_model.fit(X_train, y_train, epochs=5)

os.makedirs("../backend/app/models", exist_ok=True)
cnn_model.save("../backend/app/models/cnn_model.h5")

# =========================================================
# 🔥 ML PIPELINE (CORRECT WAY)
# =========================================================

# Flatten
train_features = X_train.reshape(len(X_train), -1)
test_features = X_test.reshape(len(X_test), -1)

# 🔥 SCALE DATA
scaler = StandardScaler()
train_features = scaler.fit_transform(train_features)
test_features = scaler.transform(test_features)

# 🔥 PCA (REDUCE DIMENSIONS)
pca = PCA(n_components=150)   # 🔥 IMPORTANT
train_features = pca.fit_transform(train_features)
test_features = pca.transform(test_features)

# Save scaler + PCA
joblib.dump(scaler, "../backend/app/models/scaler.pkl")
joblib.dump(pca, "../backend/app/models/pca.pkl")



# ---------------- RANDOM FOREST ----------------
rf = RandomForestClassifier(n_estimators=100)
rf.fit(train_features, y_train)



# SAVE MODELS
joblib.dump(rf, "../backend/app/models/rf.pkl")

print("✅ Models saved successfully!")

# =========================================================
# 🔥 PERFORMANCE
# =========================================================

performance = {}

# CNN
cnn_preds = cnn_model.predict(X_test)
cnn_preds = np.argmax(cnn_preds, axis=1)
performance["CNN"] = float(accuracy_score(y_test, cnn_preds))



# RF
rf_preds = rf.predict(test_features)
performance["RF"] = float(accuracy_score(y_test, rf_preds))



# SAVE PERFORMANCE
with open("../backend/app/models/performance.json", "w") as f:
    json.dump(performance, f)

print("✅ Performance saved!")

print("\n📊 Model Accuracy:")
for model_name, acc in performance.items():
    print(f"{model_name}: {acc * 100:.2f}%")