CREATE UNIQUE INDEX one_active_release ON releases(active) WHERE active=1;
