-- Lets the root admin grant someone the Lumin UNI data tools (price suggestions and publishing)
-- without giving them any other admin power. Root always has it.
ALTER TABLE public.admins ADD COLUMN IF NOT EXISTS can_manage_uni BOOLEAN NOT NULL DEFAULT false;
UPDATE public.admins SET can_manage_uni = true WHERE is_root;
