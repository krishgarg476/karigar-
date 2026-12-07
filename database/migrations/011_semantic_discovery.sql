CREATE TABLE karigar.public_search_embeddings (
  path text NOT NULL CHECK (path ~ '^/(shop|makers|explore)(/|\?)'),
  model text NOT NULL CHECK(length(model) BETWEEN 1 AND 120),
  fingerprint text NOT NULL CHECK(fingerprint ~ '^[0-9a-f]{64}$'),
  vector real[] NOT NULL CHECK(array_ndims(vector)=1 AND cardinality(vector) BETWEEN 16 AND 3072),
  indexed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(path, model)
);
