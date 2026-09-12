INSERT IGNORE INTO users (username, password, email, full_name, role, enabled, created_at, updated_at) 
VALUES ('admin', '$2a$10$GRLdNijSQMUvl/au9ofL.eDwmoohzzS7.rmNSJZ.0FxO/BTk76klW', 'admin@etm.com', 'System Admin', 'ADMIN', true, NOW(), NOW());
-- Password for admin is 'admin123'

INSERT IGNORE INTO users (username, password, email, full_name, role, enabled, created_at, updated_at) 
VALUES ('teacher1', '$2a$10$GRLdNijSQMUvl/au9ofL.eDwmoohzzS7.rmNSJZ.0FxO/BTk76klW', 'teacher1@etm.com', 'John Teacher', 'TEACHER', true, NOW(), NOW());
-- Password is 'admin123'

INSERT IGNORE INTO users (username, password, email, full_name, role, enabled, created_at, updated_at) 
VALUES ('student1', '$2a$10$GRLdNijSQMUvl/au9ofL.eDwmoohzzS7.rmNSJZ.0FxO/BTk76klW', 'student1@etm.com', 'Alice Student', 'STUDENT', true, NOW(), NOW());
-- Password is 'admin123'

INSERT IGNORE INTO users (username, password, email, full_name, role, enabled, created_at, updated_at) 
VALUES ('student2', '$2a$10$GRLdNijSQMUvl/au9ofL.eDwmoohzzS7.rmNSJZ.0FxO/BTk76klW', 'student2@etm.com', 'Bob Student', 'STUDENT', true, NOW(), NOW());
-- Password is 'admin123'
