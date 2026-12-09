# Nguồn của themes/

- Kho gốc: https://github.com/VoltAgent/awesome-design-md, giấy phép MIT (xem `LICENSE` cùng thư mục, Copyright (c) 2026 VoltAgent).
- Bản chép: commit `7bbe41f` («Link all README collection entries to getdesign.md»), thư mục `design-md/`, 134 tệp `DESIGN.md`.
- `md/<tên>.md`: bản chép NGUYÊN VĂN từng `DESIGN.md`, không sửa.
- `css/<tên>.css` và `index.json`: do `tools/build-themes.py` sinh từ `md/`; chạy lại `python3 tools/build-themes.py --src <đường dẫn tới design-md>` để dựng lại, `--check` để kiểm khớp.
- 124 tệp có phần đầu có cấu trúc (màu, kiểu chữ, bo góc, khoảng cách). 10 tệp (kraken, lamborghini, lovable, mastercard, runwayml, sanity, spotify, starbucks, tesla, theverge) chỉ có văn bản: màu lấy từ mã hex trong lời, nhiều nhất trước.
- Tên màu nền, chữ, nhấn, bề mặt, viền (`--t-bg`, `--t-fg`, `--t-accent`, `--t-surface`, `--t-border`) chọn theo tên màu trong tệp; khi không có tên khớp thì chọn theo bảng màu và `index.json` ghi tên trường đó ở `inferred`.
- Tên thương hiệu chỉ để chỉ nguồn của phân tích; theme không chứa logo hay chữ ký thương hiệu. Nhãn hiệu thuộc chủ của chúng.
