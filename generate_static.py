import os
import json
import re

DATA_DIR = os.path.abspath("./extracted_data")


def get_sorted_ids(category):
    category_dir = os.path.join(DATA_DIR, category)
    if not os.path.exists(category_dir):
        return []

    files = os.listdir(category_dir)
    ids = []
    pattern = re.compile(rf"{category}_(\d+)\.json")

    for filename in files:
        match = pattern.match(filename)
        if match:
            ids.append(int(match.group(1)))

    return sorted(ids)


def summarize_part_topic(category, part):
    if category == "reading":
        passage = part.get("passage", "")
        lines = [
            re.sub(r"^\([A-Z]\)\s*", "", l.strip())
            for l in passage.splitlines()
            if l.strip() and not re.match(r"^Bài đọc$", l.strip(), re.I)
        ]
        if not lines:
            return f"Part {part.get('part_number', '')}"
        first = lines[0]
        words = first.split()
        return " ".join(words[:7]) + ("..." if len(words) > 7 else "")
    elif category == "listening":
        qs = part.get("questions", [])
        if qs:
            q1 = re.sub(r"^Câu\s*\d+\s*:\s*", "", qs[0].get("question", "")).strip()
            words = q1.split()
            return " ".join(words[:7]) + ("..." if len(words) > 7 else "")
        return f"Part {part.get('part_number', '')}"
    elif category == "writing":
        q = part.get("question", "")
        for line in q.splitlines():
            line = line.strip()
            if re.match(r"^(Write a|Write an|Read the following|You have received|You have asked|Your English-speaking)", line, re.I):
                words = line.split()
                return " ".join(words[:9]) + ("..." if len(words) > 9 else "")
        lines = [l.strip() for l in q.splitlines() if l.strip() and "spend about" not in l.lower()]
        if lines:
            words = lines[0].split()
            return " ".join(words[:9]) + ("..." if len(words) > 9 else "")
        return f"Task {part.get('part_number', '')}"
    elif category == "speaking":
        q = part.get("question", "")
        for line in q.splitlines():
            line = line.strip()
            if line:
                line = re.sub(r"^(Let['’]s talk about|Situation:|Topic:)\s*", "", line, flags=re.I)
                words = line.split()
                return " ".join(words[:8]) + ("..." if len(words) > 8 else "")
        return f"Part {part.get('part_number', '')}"
    return ""


def build_exam_meta(category, test_id):
    fp = os.path.join(DATA_DIR, category, f"{category}_{test_id}.json")
    with open(fp, "r", encoding="utf-8") as f:
        data = json.load(f)

    parts = data.get("parts", [])
    topics = [summarize_part_topic(category, p) for p in parts]
    question_count = len(data.get("questions", [])) if category in ("reading", "listening") else len(parts)
    duration_map = {
        "reading": 60,
        "listening": 40,
        "writing": 60,
        "speaking": 12,
    }
    return {
        "id": test_id,
        "category": category,
        "title": data.get("title", f"Đề {category} số {test_id:02d}"),
        "parts_count": len(parts),
        "questions_count": question_count,
        "duration_minutes": duration_map.get(category, 60),
        "topics": topics,
    }


def main():
    categories = ["reading", "listening", "writing", "speaking"]
    result = {}
    meta = {}
    for cat in categories:
        ids = get_sorted_ids(cat)
        result[cat] = ids
        meta[cat] = [build_exam_meta(cat, tid) for tid in ids]

    output_path = os.path.join(DATA_DIR, "exams.json")
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=2)

    meta_path = os.path.join(DATA_DIR, "exams_meta.json")
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)

    print(f"Successfully generated {output_path} and {meta_path} with:")
    for cat, ids in result.items():
        print(f"  - {cat}: {len(ids)} exams")


if __name__ == "__main__":
    main()
