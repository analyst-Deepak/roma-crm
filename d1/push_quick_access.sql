-- ==========================================================
-- QUICK ACCESS TOOLS MIGRATION & DATA DUMP
-- ==========================================================

CREATE TABLE IF NOT EXISTS Quick_Access (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    title TEXT NOT NULL,
    url TEXT NOT NULL,
    category TEXT DEFAULT 'OTHER',
    sort_order INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

DELETE FROM Quick_Access;

INSERT INTO Quick_Access (id, name, title, url, category, sort_order) VALUES
(1, 'Product Training Video', 'Product Training Video', 'https://drive.google.com/file/d/1aZXJI9BkV042hRil-FN3KHY4K-E4QDfl/view?usp=sharing', 'OTHER', 1),
(2, 'Technical Help Form', 'Technical Help Form', 'https://docs.google.com/forms/d/e/1FAIpQLScf0KJBQlCXEA9aA597Fq6zB6cCTpsB_yVjZ-EkaGBXUVE5Vg/viewform?usp=dialog', 'OTHER', 2),
(3, 'System Alteration Form', 'System Alteration Form', 'https://docs.google.com/forms/d/e/1FAIpQLSewFXJwJjtXErhqO_PoCLqIi-eH7i3Qau94LcnARJsgiwf2Lw/viewform?usp=dialog', 'OTHER', 3),
(4, 'Leave Application', 'Leave Application', 'https://docs.google.com/forms/d/e/1FAIpQLSdyJDuUMLR7oI-1rULcwEYn-CWISSb-DUl-vWZxLlURbBaxQQ/viewform', 'OTHER', 4),
(5, 'Attendance', 'Attendance', 'https://attendance01.vercel.app/login', 'OTHER', 5),
(6, 'Rate Enquiry Form', 'Rate Enquiry Form', 'https://docs.google.com/forms/d/e/1FAIpQLSeWOajIs6LAXdPH4hzBxCOjFi5yQ9zQi7DvT4gs6pHmCC8e0Q/viewform', 'OTHER', 6),
(7, 'Sample Form', 'Sample Form', 'https://docs.google.com/forms/d/e/1FAIpQLScT6Sr_RzbeC5lA2w3LFs9pptct8yxQ6-DLsv6fm9prRPlveQ/viewform?usp=dialog', 'OTHER', 7),
(8, 'Sales Deck', 'Sales Deck', 'https://docs.google.com/spreadsheets/d/12nzS8YyzEv_1BeW7KGfxdiVDIQb_w5c1oxXa3liHyoY/edit?usp=drive_open&ouid=113906479186417162902', 'OTHER', 8),
(9, 'Company Verification Form', 'Company Verification Form', 'https://docs.google.com/forms/d/e/1FAIpQLScdqqiXwcYrjE_dgKyoRlB8nt2nYIMGG9D4A3EWlZPD2IUFDQ/viewform', 'OTHER', 9);
