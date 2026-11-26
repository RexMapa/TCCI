-- Run after schema.sql. Safe to run again; existing records are retained.
BEGIN;
CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash text PRIMARY KEY,
  expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS admin_login_limits (
  client_hash text PRIMARY KEY,
  window_start timestamptz NOT NULL,
  attempts integer NOT NULL
);
CREATE TABLE IF NOT EXISTS testimonial_uploads (
  pathname text PRIMARY KEY,
  url text NOT NULL,
  media_type text NOT NULL CHECK (media_type IN ('image', 'video')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS testimonials (
  id uuid PRIMARY KEY,
  name varchar(120) NOT NULL,
  destination varchar(120) NOT NULL DEFAULT '',
  description varchar(2000) NOT NULL DEFAULT '',
  year integer NOT NULL CHECK (year BETWEEN 2000 AND 2100),
  media_path text REFERENCES testimonial_uploads(pathname),
  published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS testimonials_public_idx ON testimonials(published, year DESC, created_at DESC);
COMMIT;

-- Import the original testimonial text once. Uploaded videos were absent from the source ZIP.
BEGIN;
CREATE TABLE IF NOT EXISTS tcci_migrations (version text PRIMARY KEY);
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT 'b7ffb5af-c3ec-4946-8f9d-993477207721'::uuid,'Jaime','Canada YCP','Start: Jan 10, 2023
Interview: Apr 24, 2023',2023,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT '89d027dc-114e-4fb6-84fe-db3290cccaee'::uuid,'Jemmy','Norway','Start: Oct 30, 2022
Interview: May 08, 2023',2023,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT 'a3ed3ad8-e980-4649-8e4b-1f65ec37f0b2'::uuid,'Aprilyn','Canada YCP','Start: Feb 02, 2023
Interview: May 11, 2023',2023,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT '32c2e5e0-b5ed-4efe-8ded-9a5bf98416db'::uuid,'Joseph','Norway','Start: Nov 21, 2022
Interview: May 11, 2023',2023,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT '68ee9c73-e211-4a42-8a3c-04e240c17c99'::uuid,'Marciana','Norway','Start: May 15, 2023
Interview: Jun 19, 2023',2023,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT '1f2b0664-3ced-4fe5-8245-a7addbbaff55'::uuid,'Richard','Norway','Start: May 22, 2023
Interview: Jul 27, 2023',2023,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT '5b267da3-3615-4905-8b12-57e7c15157fa'::uuid,'Whitney','Canada YCP','Start: Feb 06, 2023
Interview: Aug 14, 2023',2023,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT 'b4c08a11-dc1e-46f8-8ad7-1222de4eab94'::uuid,'Asnayra','Canada YCP','Start: Apr 08, 2023
Interview: Aug 15, 2023',2023,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT '5e85e063-77b0-435a-8f68-5aeda4e367a1'::uuid,'Eva','Canada YCP','Start: Apr 08, 2023
Interview: Sept 07, 2023',2023,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT '4ded6755-f37b-4640-8975-3005fc14f9d5'::uuid,'Michael','Norway','Start: Apr 13, 2023
Interview: Sept 12, 2023',2023,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT '9b7ac702-32ae-43f9-8e0b-98f6a755cf85'::uuid,'Charles','Norway','Start: May 30, 2023
Interview: Sept 19, 2023',2023,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT '022e12e8-c7cb-49ce-8e0b-9beb16ac26f7'::uuid,'Krisee','Canada YCP','Start: Mar 24, 2023
Interview: Sept 20, 2023',2023,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT '0af007e0-86d0-4f1a-878c-71ac2ec54631'::uuid,'Jovy','Norway','Start: Mar 30, 2023
Interview: Sept 25, 2023',2023,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT '87257e54-30ae-4a30-8d22-a930f3683010'::uuid,'Ni Wayan','Norway','Start: Apr 03, 2023
Interview: Oct 16, 2023',2023,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT '19377422-e456-4109-8fdb-b6a245f5d5ac'::uuid,'Chonna','Norway','Start: Apr 19, 2023
Interview: Oct 23, 2023',2023,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT '07503747-aabb-4a11-898f-9cf96d89173e'::uuid,'Selarge','IMP','Start: Apr 30, 2023
Interview: Oct 23, 2023',2023,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT 'ac6dd528-3c4d-4b76-846c-7e1fe32ce3d9'::uuid,'Jessacris','Norway','Start Date: Mar 29, 2023
Interview: Jan 07, 2024',2024,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT '5c063b8d-1759-43e5-8241-38da62a62e3d'::uuid,'Michelle','Norway','Start Date: Mar 16, 2023
Interview: Jan 08, 2024',2024,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT 'cb4d9553-bf02-49d7-8c36-8c7b7685cf6f'::uuid,'Glenda','Canada YCP','Start Date: Mar 24, 2023
Interview: Jan 28, 2024',2024,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT '542e5614-b26e-470a-8717-5ec8684d7c9d'::uuid,'Anggun','Norway','Start Date: Aug 14, 2023
Interview: Feb 04, 2024',2024,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT 'fd09dd96-3aa0-47aa-8edf-11ddaf1536b8'::uuid,'Aris','Norway','Start Date: Jul 06, 2023
Interview: Feb 15, 2024',2024,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT '8700811c-af35-4de1-8e16-d00c74a03066'::uuid,'Mir','Canada YCP','Start Date: Aug 14, 2023
Interview: Mar 07, 2024',2024,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT 'f9b21521-8eb7-47d9-8053-1eecad1332a5'::uuid,'Leonardo','Norway','Start Date: Jun 18, 2023
Interview: Apr 26, 2024',2024,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT '420de655-1c30-4fc4-8bb3-ada07e29c8a2'::uuid,'Maria','Norway','Start Date: Sep 30, 2023
Interview: Apr 29, 2024',2024,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT 'c1f2533e-09b3-47b4-8a45-5c2a222e8113'::uuid,'Felman','Slovenia','Start Date: Aug 11, 2024
Interview: Sep 13, 2024',2024,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT '9ea97a33-b1ad-4acd-8ca3-f1a9db8a5423'::uuid,'Leah','Canada YCP','Start Date: Sep 10, 2023
Interview: Sep 26, 2024',2024,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT 'c0cf3706-0f7f-41be-8889-eb6df2a909a7'::uuid,'Jaquelyn','Norway','Start Date: Aug 28, 2023
Interview: Oct 11, 2024',2024,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT '64418d62-a227-4959-8191-afce55737b87'::uuid,'Fitryani','Norway','Start Date: Jul 03, 2023
Interview: Oct 16, 2024',2024,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT 'f1faaf65-bbb5-4555-8f79-bdd929277b13'::uuid,'Jerwin','Norway','Start Date: Feb 24, 2023
Interview: Oct 18, 2024',2024,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT '5ad9cf58-c3f2-46db-855e-62419ae328ad'::uuid,'Luh','Norway','Start Date: Sep 16, 2024
Interview: Nov 12, 2024',2024,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT '640aeaa0-6b36-42ee-82a4-72890a919597'::uuid,'Ailyn','Norway','Start Date: Dec 20, 2022
Interview: Dec 05, 2024',2024,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT 'b2194765-2b99-4ddf-897f-9c62df000096'::uuid,'Norberta','New Zealand','Start Date: Mar 28, 2024
Interview: Nov 12, 2024',2025,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT '8f0a1631-5f4c-4f48-87b5-c942297f9661'::uuid,'Mark','Norway','Start Date: Jan 16, 2023
Interview: Feb 21, 2025',2025,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT '3ee57434-f7b8-452a-8f20-a91b00d8f6a5'::uuid,'Clarissa','Norway','Start Date :May 27, 2023
Interview : August 26, 2025',2025,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT '71004159-8b6e-4c55-898d-02746a8bcb16'::uuid,'Cristina','Norway','Start Date :May 02, 2023
Interview : August 26, 2025',2025,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT 'f7f558ae-5e8b-41ce-8a96-ec41900fc9b4'::uuid,'Edgar','Canada','Start Date:October 30,2023
Interview: July 02, 2025',2025,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT '17d99bab-e74d-4c7c-828f-ac1b37d91046'::uuid,'Femarie','Ireland','Start Date:October 30,2023
Interview: July 02, 2025',2025,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT '873c9718-80ff-404c-8fd7-88d6b473d9cb'::uuid,'Jaquelyn','Norway','Start Date :August 28, 2023
Interview : August 26, 2025',2025,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT 'c037547a-c38c-4a42-8c92-1eb485144fcb'::uuid,'Michael','Slovenia','Start Date:November 05,2024
Interview:September 24,2025',2025,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT 'db4169ae-1a05-48a1-8d1f-6e41ca03efcc'::uuid,'Joren','Norway','Start Date :May 16, 2023
Interview : August 26, 2025',2025,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT 'b7b49637-2401-485f-8352-79467850ddc4'::uuid,'Liwayway','Norway','Start Date:November 16,2022
Interview:August 26,2025',2025,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT 'c23accf5-578f-43b8-8fba-6c39ca3646a6'::uuid,'Nelia','Norway','Start Date:May 03, 2023
Interview: August 26, 2025',2025,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT 'e0f54a69-c8d0-44e1-81c8-22d50c0c6e95'::uuid,'Riza','Malta','Start Date:December 03,2023
Interview: August 26,2025',2025,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT '3d6b2de2-8d13-47a5-8351-5115dd438a73'::uuid,'Sheryl','Norway','Start Date :July 09, 2023
Interview : August 26, 2025',2025,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT 'a6c728b9-db94-42f2-8289-a22e96d12ac0'::uuid,'Soledad','Norway','Start Date :March 23, 2023
Interview : August 26, 2025',2025,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT 'aa040f28-3413-4496-8308-ee6eb79c7060'::uuid,'Rosana','Austria','Start Date: June 28, 2025
Interview: Jan 27, 2026',2026,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT '1b451247-9334-4260-8462-3c60177b1193'::uuid,'Christine Joy','Canada YNP','Start Date: Jan 03, 2026
Interview: April 14, 2026',2026,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO testimonials(id,name,destination,description,year,published) SELECT 'ebc74c3a-7f8a-4de1-95d0-91e97bc62651'::uuid,'Ms. Anggun','','Pre-Visa Processing',2026,true WHERE NOT EXISTS (SELECT 1 FROM tcci_migrations WHERE version='original-testimonials-v1') ON CONFLICT(id) DO NOTHING;
INSERT INTO tcci_migrations(version) VALUES('original-testimonials-v1') ON CONFLICT DO NOTHING;
COMMIT;
