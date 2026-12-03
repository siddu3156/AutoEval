import open_clip
import torch
from PIL import Image


device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')

# Load model once at module level (runs when server starts, not per-request)
model, preprocess, tokenizer = open_clip.create_model_and_transforms(
    'ViT-B-32',
    pretrained='openai'
)
model = model.to(device)
model.eval()


def _transform(x: torch.Tensor) -> torch.Tensor:
    """Non-linearly scale cosine similarities so that scores below 0.9 are penalised."""
    return torch.where(
        x >= 0.9, x,
        0.5 * (x / 0.85)
    )


def image_similarity(truth_file: Image.Image, image_files: list) -> "numpy.ndarray":
    """
    Compute CLIP-based cosine similarity between a reference image and a list of student images.

    Args:
        truth_file:   Reference PIL Image.
        image_files:  List of PIL Images to compare against.

    Returns:
        NumPy array of similarity scores (one per image in image_files).
    """
    import numpy as np

    if not image_files:
        return np.array([], dtype=float)

    truth_tensor = preprocess(truth_file).unsqueeze(0).to(device)
    test_tensors = torch.stack([preprocess(img) for img in image_files]).to(device)

    with torch.no_grad():
        truth_embed = model.encode_image(truth_tensor)
        test_embeds = model.encode_image(test_tensors)

    similarities = torch.nn.functional.cosine_similarity(truth_embed, test_embeds)
    return _transform(similarities).cpu().numpy()
