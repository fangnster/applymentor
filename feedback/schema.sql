CREATE TABLE IF NOT EXISTS reports (
 digest TEXT PRIMARY KEY,
 week INTEGER NOT NULL,
 scenario TEXT NOT NULL,
 outcome TEXT NOT NULL,
 policy TEXT NOT NULL
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS by_week ON reports(week);
CREATE TABLE IF NOT EXISTS published (
 scenario TEXT PRIMARY KEY, week INTEGER NOT NULL, volume TEXT NOT NULL, signal TEXT NOT NULL
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS revoked (digest TEXT PRIMARY KEY, week INTEGER NOT NULL) WITHOUT ROWID;

-- Apply before upgrading the worker. Older workers can continue writing.
CREATE TABLE IF NOT EXISTS report_totals (
 week INTEGER PRIMARY KEY, n INTEGER NOT NULL CHECK(n >= 0)
);
CREATE TRIGGER IF NOT EXISTS report_add AFTER INSERT ON reports BEGIN
 INSERT INTO report_totals VALUES(NEW.week,1)
 ON CONFLICT(week) DO UPDATE SET n=n+1;
END;
CREATE TRIGGER IF NOT EXISTS report_remove AFTER DELETE ON reports BEGIN
 UPDATE report_totals SET n=n-1 WHERE week=OLD.week;
 DELETE FROM report_totals WHERE week=OLD.week AND n=0;
END;
CREATE TRIGGER IF NOT EXISTS report_move AFTER UPDATE OF week ON reports
WHEN NEW.week <> OLD.week BEGIN
 UPDATE report_totals SET n=n-1 WHERE week=OLD.week;
 DELETE FROM report_totals WHERE week=OLD.week AND n=0;
 INSERT INTO report_totals VALUES(NEW.week,1)
 ON CONFLICT(week) DO UPDATE SET n=n+1;
END;
INSERT INTO report_totals SELECT week,count(*) FROM reports GROUP BY week
 ON CONFLICT(week) DO UPDATE SET n=excluded.n;
