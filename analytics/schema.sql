-- No event log. Only bounded counters, with no user or session columns.
CREATE TABLE IF NOT EXISTS traffic (
  day TEXT NOT NULL,
  mode TEXT NOT NULL CHECK(mode IN ('live','qa')),
  site TEXT NOT NULL CHECK(site IN ('main','backup')),
  area TEXT NOT NULL CHECK(area IN ('home','seeker','recruit','site')),
  metric TEXT NOT NULL,
  n INTEGER NOT NULL CHECK(n>0),
  PRIMARY KEY(day,mode,site,area,metric)
) WITHOUT ROWID;

CREATE VIEW IF NOT EXISTS daily AS
SELECT day,site,
 sum(iif(metric='browser',n,0)) AS browsers,
 sum(iif(metric='first',n,0)) AS first_seen,
 sum(iif(metric='d7',n,0)) AS day7_returns,
 sum(iif(metric='open' AND area='home',n,0)) AS home,
 sum(iif(metric='open' AND area='seeker',n,0)) AS seekers,
 sum(iif(metric='open' AND area='recruit',n,0)) AS recruiters,
 sum(iif(metric='search',n,0)) AS searches,
 sum(iif(metric='result',n,0)) AS nonempty,
 sum(iif(metric='save',n,0)) AS saves,
 sum(iif(metric='star',n,0)) AS star_clicks,
 sum(iif(metric='support',n,0)) AS sponsor_clicks
FROM traffic WHERE mode='live' GROUP BY day,site;

-- Purge old days on the first write of a new day, not on every request.
CREATE TABLE IF NOT EXISTS housekeeping (day TEXT PRIMARY KEY) WITHOUT ROWID;
CREATE TRIGGER IF NOT EXISTS expire_traffic AFTER INSERT ON traffic
WHEN NOT EXISTS (SELECT 1 FROM housekeeping WHERE day=NEW.day)
BEGIN
  DELETE FROM traffic WHERE day < date(NEW.day,'-89 days');
  DELETE FROM housekeeping;
  INSERT INTO housekeeping VALUES(NEW.day);
END;

-- A random receipt per delivery, never shared between batches or visitors.
-- No rows, payloads, identifiers of people or precise timestamps are retained.
CREATE TABLE IF NOT EXISTS usage_receipts (
  day TEXT NOT NULL, mode TEXT NOT NULL, site TEXT NOT NULL,
  token TEXT NOT NULL, claim TEXT NOT NULL,
  PRIMARY KEY(day,mode,site,token)
) WITHOUT ROWID;
CREATE TRIGGER IF NOT EXISTS expire_usage_receipts AFTER INSERT ON housekeeping
BEGIN
  DELETE FROM usage_receipts WHERE day < date(NEW.day,'-1 day');
END;
