# Chấm điểm UI/UX

Gom từ tài liệu «Scoring UIUX chuẩn» (owner, 30/11/2026). Trang: https://uiux.giatbh.io.vn/scoring/

Không có một chuẩn quốc tế duy nhất chấm cả UI lẫn UX trên thang 100. Kết hợp các chuẩn về usability, accessibility, visual design và dữ liệu dùng thật.

## 1. Các chuẩn đang dùng

| Framework | Đánh giá | Thang điểm |
|---|---|---|
| ISO 9241-11 | Hiệu quả, hiệu suất, sự hài lòng | Không cố định |
| Nielsen's 10 Heuristics | Chất lượng tương tác, tính dễ dùng | Mức nghiêm trọng 0–4 |
| SUS | Mức độ dễ dùng | 0–100 |
| UMUX-LITE | Tính hữu ích và dễ dùng | 1–7, quy đổi được |
| UEQ | Trải nghiệm tổng thể, cảm xúc, sự mới mẻ | −3 đến +3 |
| VisAWI | Thẩm mỹ giao diện | 1–7 |
| WCAG 2.2 | Khả năng tiếp cận | A, AA, AAA |
| Google HEART | Trải nghiệm qua hành vi thật | KPI theo sản phẩm |
| Lighthouse | Accessibility, hiệu năng web | 0–100 |

ISO và WCAG là chuẩn chính thức. SUS, UEQ, UMUX là phương pháp đo đã kiểm định. Chúng bổ sung cho nhau.

## 2. Rubric (tổng 100)

Mỗi tiêu chí chấm 0–10, nhân trọng số. Rubric đề xuất, chưa kiểm định.

| Tiêu chí | Trọng số | Nội dung |
|---|---|---|
| Visual Design | 15% | Typography, màu sắc, bố cục, thẩm mỹ |
| Visual Hierarchy | 10% | Thứ tự ưu tiên thông tin, điểm tập trung |
| Consistency | 10% | Design token, spacing, component |
| Usability | 15% | Hiểu và dùng được chức năng |
| Interaction Design | 10% | Feedback, motion, trạng thái tương tác |
| Cognitive Load | 10% | Công suy nghĩ của người dùng |
| Task Efficiency | 10% | Hoàn thành việc có thuận tiện không |
| Accessibility | 10% | Contrast, bàn phím, screen reader |
| Error & Edge Cases | 5% | Rỗng, đang tải, lỗi, phục hồi |
| Emotional Experience | 5% | Tinh tế, tin cậy, thích thú |

## 3. Các mức chất lượng

| Điểm | Mức | Đặc điểm |
|---|---|---|
| 0–39 | Poor | Cản trở người dùng |
| 40–59 | Functional | Có chức năng nhưng nhiều vấn đề |
| 60–69 | Acceptable | Dùng được |
| 70–79 | Production-ready | Tương đối hoàn chỉnh |
| 80–89 | Polished | Chỉn chu, nhất quán |
| 90–94 | Premium | Tinh tế tới từng tương tác |
| 95–100 | Exceptional | Vượt trội theo rubric |

Một lỗi nặng làm người dùng không xong tác vụ chính vẫn chặn release, kể cả khi tổng điểm là 90.

## 4. Chấm tự động: ba lớp độc lập

```
Input (Screenshot · DOM · CSS · Interaction trace)
  ├─ Visual Judge  — vision model: thẩm mỹ, thứ bậc
  ├─ Rule Engine   — DOM, contrast, spacing, accessibility
  └─ UX Agent      — thao tác thật: tác vụ, độ dễ dùng, chỗ vướng
        ↓
Score Aggregator (trọng số · bằng chứng · độ tin cậy · mức nghiêm trọng)
        ↓
UI/UX Quality Report (điểm · lỗi · cách sửa · so với lần trước)
```

Hợp với vòng lặp Generate UI → Evaluate → Improve → Re-evaluate. UI đẹp và UX tốt là hai biến độc lập: lưu cả vector điểm thành phần, không chỉ tổng điểm.

## 5. Bộ tài liệu

Chính thống, có cách chấm:
- Nielsen Norman Group, Heuristic Evaluation + Severity ratings — https://www.nngroup.com/articles/ten-usability-heuristics/
- VisAWI — simplicity, diversity, colorfulness, craftsmanship; 18 câu, bản rút gọn 4 câu
- UEQ Handbook + benchmark — https://www.ueq-online.org/
- WCAG 2.2 — https://www.w3.org/TR/WCAG22/ · quick ref https://www.w3.org/WAI/WCAG22/quickref/
- Microsoft HAX Toolkit, 18 nguyên tắc AI UX — https://www.microsoft.com/en-us/haxtoolkit/
- Google HEART — Happiness, Engagement, Adoption, Retention, Task success

Guideline để rút luật: Apple HIG, Material Design 3, IBM Carbon, Microsoft Fluent 2, Adobe Spectrum, Refactoring UI, Laws of UX, Baymard Institute.

Công cụ chấm tự động: axe-core, Lighthouse, Design2Code, Playwright, Storybook testing, WebAIM checklist.

Kho tri thức cho dự án agent:

```
ui-ux-evaluation/
├─ 01-visual-quality/       VisAWI + Apple HIG + Refactoring UI
├─ 02-usability/            Nielsen Heuristics + ISO 9241-11
├─ 03-accessibility/        WCAG 2.2 + axe-core
├─ 04-interaction-design/   Material + Apple HIG
├─ 05-agent-experience/     Microsoft HAX Toolkit
├─ 06-user-experience/      UEQ + SUS + HEART
├─ 07-automated-evaluation/ Playwright + Lighthouse + Design2Code
├─ 08-scoring-rubric/       tiêu chí, trọng số, ngưỡng
└─ 09-calibration-dataset/  giao diện mẫu do người chấm
```

Chỉ đọc 5 bộ: VisAWI, Nielsen Heuristics, WCAG 2.2, Apple HIG, Microsoft HAX.

VisAWI và UEQ vốn là khảo sát người dùng. Chuyển thành rubric cho LLM thì phải hiệu chỉnh bằng giao diện mẫu đã có người chấm.
