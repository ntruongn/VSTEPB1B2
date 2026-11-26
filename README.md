# Luyện Thi VSTEP Online (B1 - B2 - C1)

Ứng dụng web luyện đề & thi thử tiếng Anh theo định dạng chuẩn VSTEP 4 kỹ năng (**Nghe – Đọc – Viết – Nói**), thiết kế đồng bộ trải nghiệm với trang **[Luyện đề | Luyện thi VSTEP](https://app.luyenthivstep.vn/practice)**.

---

## Tính Năng Chính

1. **Khu Vực Luyện Đề (`/practice`)**:
   - Lọc trực tiếp theo kỹ năng (**Tất cả / Nghe / Đọc / Viết / Nói**), trạng thái (**Tất cả / Chưa làm / Đã hoàn thành**), và tìm kiếm theo mã đề hoặc chủ đề.
   - Hỗ trợ **Luyện Full đề kỹ năng** hoặc **Luyện riêng từng Part / Task** (Part 1, Part 2, Part 3, Part 4).
   - Kho dữ liệu gồm **112 bộ đề hoàn chỉnh**: 15 đề Nghe (45 Part), 13 đề Đọc (52 Part), 30 đề Viết (60 Task), 54 đề Nói (162 Part).

2. **Thi Thử VSTEP Full 4 Kỹ Năng (`#/mock`)**:
   - Ghép bộ đề ngẫu nhiên hoặc tự chọn cho cả 4 kỹ năng liên tiếp (**Nghe → Đọc → Viết → Nói**) và tổng hợp điểm trung bình quy đổi bậc VSTEP.

3. **Làm Bài Chuẩn Phòng Thi & Hỗ Trợ Luyện Tập**:
   - **Đồng hồ đếm ngược chuẩn VSTEP cho cả 4 kỹ năng** (Listening 40p, Reading 60p, Writing 60p, Speaking 12p + đồng hồ chuẩn bị 60s cho Part 2 & 3).
   - **Listening**: Tự động chuyển đổi nguồn phát Audio dự phòng (`luyenthivstep.vn` / `app.luyenthivstep.vn`), chỉnh tốc độ nghe (`0.85x`, `1.0x`, `1.2x`), xem **Transcript** và **Bản dịch tiếng Việt**.
   - **Reading**: Giao diện chia đôi màn hình, đánh dấu câu cần xem lại (**Flag**), đếm câu đã làm theo từng Part, **Dịch từng câu khi rê chuột** và xem giải thích đúng/sai cho từng phương án.
   - **Writing**: Tự động lưu nháp trên trình duyệt, đếm số từ theo chuẩn Task 1 (≥120 từ) & Task 2 (≥250 từ), chấm ước tính tiêu chí VSTEP, kèm **Dàn ý & Bài mẫu B2** (luyện điền cụm từ học thuật & viết gợi nhớ từng câu cho mọi đề).
   - **Speaking**: Công cụ **Kiểm tra Loa & Micro** trực quan, thanh đo âm lượng thu âm trực tiếp, nghe lại & tải file `.webm`, kèm gợi ý cấu trúc trả lời B1–B2.

4. **Quy Đổi Điểm Thang 10 VSTEP & Lịch Sử Làm Bài (`#/history`)**:
   - Tự động quy đổi điểm trắc nghiệm sang thang điểm 10 chuẩn VSTEP (làm tròn `0.5`) và ước tính bậc (**B1: 4.0–5.5**, **B2: 6.0–8.0**, **C1: 8.5–10.0**).
   - Lưu toàn bộ lịch sử làm bài và tiến độ học tập ngay trên trình duyệt (`localStorage`).

---

## Cài Đặt & Chạy Ứng Dụng

### Cách 1: Chạy qua Flask Server
```bash
pip install -r requirements.txt
python app.py
```
Mở trình duyệt tại: **[http://localhost:8888/practice](http://localhost:8888/practice)**

### Cách 2: Chạy dạng Static Web (GitHub Pages / HTTP Server)
```bash
python generate_static.py
python -m http.server 8080
```
Mở trình duyệt tại: **[http://localhost:8080/#/practice](http://localhost:8080/#/practice)**
