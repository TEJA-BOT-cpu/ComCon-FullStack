-- Store logos separately from company metadata and retain legacy external logo URLs.
CREATE TABLE company_logos (
    company_id BIGINT PRIMARY KEY REFERENCES companies(id) ON DELETE CASCADE,
    content_type VARCHAR(30) NOT NULL CHECK (content_type IN ('image/png', 'image/jpeg')),
    image_data BYTEA NOT NULL CHECK (octet_length(image_data) BETWEEN 1 AND 2097152)
);
