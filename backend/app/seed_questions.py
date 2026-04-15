"""
Seed the questions table from seed_data/questions.json.
Run with: python -m app.seed_questions
"""
import asyncio
import json
import os
import sys

# Ensure backend/ is on sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import engine, AsyncSessionLocal, Base
from app.models.question import Question


SEED_FILE = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    "..",
    "seed_data",
    "questions.json",
)


async def load_embedding_model():
    try:
        from sentence_transformers import SentenceTransformer
        print("Loading sentence-transformers model (all-MiniLM-L6-v2)...")
        model = SentenceTransformer("all-MiniLM-L6-v2", local_files_only=True)
        print("Model loaded.")
        return model
    except Exception as e:
        print(f"Warning: Could not load sentence-transformers: {e}")
        print("Seeding without embeddings.")
        return None


async def seed(db: AsyncSession, model=None):
    seed_path = os.path.normpath(SEED_FILE)
    if not os.path.exists(seed_path):
        print(f"Seed file not found at: {seed_path}")
        sys.exit(1)

    with open(seed_path, "r") as f:
        questions_data = json.load(f)

    print(f"Found {len(questions_data)} questions in seed file.")

    inserted = 0
    skipped = 0

    for item in questions_data:
        # Check for duplicate question text
        result = await db.execute(
            select(Question).where(Question.question_text == item["question_text"])
        )
        existing = result.scalar_one_or_none()
        if existing:
            skipped += 1
            continue

        # Generate embedding
        embedding_json = None
        if model is not None:
            try:
                vec = model.encode(item["question_text"]).tolist()
                embedding_json = json.dumps(vec)
            except Exception as e:
                print(f"  Warning: embedding failed for question: {e}")

        q = Question(
            role=item["role"],
            interview_type=item["interview_type"],
            level=item["level"],
            question_text=item["question_text"],
            follow_up_hint=item.get("follow_up_hint"),
            rubric=item.get("rubric"),
            difficulty=item.get("difficulty", 3),
            tags=item.get("tags", []),
            embedding=embedding_json,
        )
        db.add(q)
        inserted += 1

        if inserted % 10 == 0:
            print(f"  Inserted {inserted} questions so far...")

    await db.commit()
    print(f"\nSeeding complete. Inserted: {inserted}, Skipped (duplicates): {skipped}")

    # Print final count
    result = await db.execute(select(Question))
    total = len(result.scalars().all())
    print(f"Total questions in database: {total}")


async def main():
    model = await load_embedding_model()

    async with AsyncSessionLocal() as db:
        await seed(db, model)


if __name__ == "__main__":
    asyncio.run(main())
