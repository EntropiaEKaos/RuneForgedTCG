# Convergence: apresentação de 28/12/2026
Visual candidate based on main 1b30bda. The entrance hall now has prominent, direct links to Casual 1v1, Commander 4P and the deck forge. The Grandhall battlefield skin uses an original engraved vector table and improves priority, seat and zone hierarchy. Card Atelier distinguishes the existing card types, champion and explicitly tagged deity archetype, with ornamental placeholders and readable state/tooltip information. The admin command center organizes actual workspaces by permission and exposes a bounded audit view; player editing avoids sending unchanged balance values and omits recovery-key material from responses.

No rules engine, card definitions, balance, authoritative runtime, deck validation or database schema changed. The only API changes are protected admin metadata/response and audit refinements. The three explicitly changed frozen visual blobs are recertified in the test, rather than removing or bypassing the freeze.

Production migration from a stale backup is a separate operational approval: preserve the Neon source and all existing rollback configuration. Do not silently overwrite either database.
