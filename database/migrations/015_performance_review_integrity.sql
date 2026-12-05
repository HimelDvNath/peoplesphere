-- Finalized performance reviews are historical records and cannot be changed.
CREATE OR REPLACE FUNCTION prevent_finalized_performance_review_mutation()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.status = 'FINALIZED' THEN
        RAISE EXCEPTION 'Finalized performance reviews are immutable';
    END IF;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_performance_review_immutable
ON performance_reviews;

CREATE TRIGGER trg_performance_review_immutable
BEFORE UPDATE OR DELETE ON performance_reviews
FOR EACH ROW
EXECUTE FUNCTION prevent_finalized_performance_review_mutation();
