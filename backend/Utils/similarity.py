from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity
import torch

# ── Singleton model – loaded once when first needed ───────────────────────
_model = None
_MODEL_NAME = 'sentence-transformers/stsb-roberta-large'


def _get_model() -> SentenceTransformer:
    global _model
    if _model is None:
        device = 'cuda' if torch.cuda.is_available() else 'cpu'
        print(f"[SBERT] Loading '{_MODEL_NAME}' on {device} ...")
        _model = SentenceTransformer(_MODEL_NAME, device=device)
        print("[SBERT] Model ready.")
    return _model


def text_similarity(key_answer: str, test_answer: str) -> float:
    """
    Semantic similarity between key_answer and test_answer using SBERT.
    Returns a float in [0.0, 1.0].

    Returns 0.0 (not an error) when either input is empty, because a blank
    student answer genuinely deserves zero marks.
    """
    if not key_answer or not key_answer.strip():
        print("[SBERT] Reference answer is empty – returning 0.0")
        return 0.0

    if not test_answer or not test_answer.strip():
        print("[SBERT] Student text is empty (OCR may have failed) – returning 0.0")
        return 0.0

    model = _get_model()
    key_emb = model.encode(key_answer)
    test_emb = model.encode(test_answer)

    sim = float(cosine_similarity([key_emb], [test_emb])[0][0])
    sim = max(0.0, min(1.0, sim))   # clamp to [0, 1] – cosine can be slightly > 1 due to float rounding
    print(f"[SBERT] Similarity: {sim:.4f}")
    return sim
