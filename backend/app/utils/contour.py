import cv2
import numpy as np


def get_tumor_contour(image):
    img = image[0]

    # Convert to uint8
    if img.max() <= 1:
        img = (img * 255).astype("uint8")
    else:
        img = img.astype("uint8")

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

    # 🔥 STEP 1: Flatten image for clustering
    pixels = gray.reshape(-1, 1).astype(np.float32)

    # 🔥 STEP 2: K-Means (2 clusters)
    _, labels, centers = cv2.kmeans(
        pixels,
        2,
        None,
        (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 10, 1.0),
        10,
        cv2.KMEANS_RANDOM_CENTERS
    )

    centers = np.uint8(centers)

    # 🔥 STEP 3: Find brighter cluster (tumor candidate)
    tumor_cluster = np.argmax(centers)

    segmented = labels.flatten()
    segmented = (segmented == tumor_cluster).astype("uint8") * 255
    segmented = segmented.reshape(gray.shape)

    # 🔥 STEP 4: Clean noise
    segmented = cv2.medianBlur(segmented, 5)

    # 🔥 STEP 5: Find contours
    contours, _ = cv2.findContours(
        segmented, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE
    )

    output = img.copy()

    if contours:
        largest = max(contours, key=cv2.contourArea)

        # Ignore too large (whole brain) or too small
        area = cv2.contourArea(largest)

        if 200 < area < 10000:
            cv2.drawContours(output, [largest], -1, (0, 0, 255), 3)

    return output