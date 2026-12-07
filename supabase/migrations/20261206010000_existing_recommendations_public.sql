-- Recommendations made before public links existed start out public too, so every one can be shared by link.
-- Their authors can still make any of them private.
update public.recommendations set is_public = true where not is_public;
