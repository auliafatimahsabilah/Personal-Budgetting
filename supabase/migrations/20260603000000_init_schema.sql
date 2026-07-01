-- ====================================================================
-- SCHEMA CREATION: TABLES
-- ====================================================================

-- 1. Profiles Table (Master Tenant Table)
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Categories Table (Isolated per tenant)
CREATE TABLE public.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
    budget_limit NUMERIC(12,2),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Transactions Table (Isolated per tenant)
CREATE TABLE public.transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
    amount NUMERIC(12,2) NOT NULL,
    transaction_date TIMESTAMPTZ NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ====================================================================
-- AUTOMATIC PROFILE CREATION ON SIGN-UP
-- ====================================================================
-- Trigger function to automatically create a profile record when a user signs up.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name)
    VALUES (
        new.id,
        new.email,
        coalesce(new.raw_user_meta_data->>'full_name', '')
    );
    
    -- Seed some default categories for the new tenant
    INSERT INTO public.categories (tenant_id, name, type) VALUES
        (new.id, 'Gaji', 'income'),
        (new.id, 'Investasi', 'income'),
        (new.id, 'Makanan', 'expense'),
        (new.id, 'Transportasi', 'expense'),
        (new.id, 'Hiburan', 'expense'),
        (new.id, 'Tagihan', 'expense');
        
    RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ====================================================================
-- STEP 1: ENABLE ROW LEVEL SECURITY (RLS)
-- ====================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

-- ====================================================================
-- STEP 2: RLS POLICIES FOR PROFILES TABLE
-- ====================================================================
CREATE POLICY "Tenants can view their own profile"
ON public.profiles FOR SELECT
USING (id = auth.uid());

CREATE POLICY "Tenants can update their own profile"
ON public.profiles FOR UPDATE
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- ====================================================================
-- STEP 3: RLS POLICIES FOR CATEGORIES TABLE
-- ====================================================================
CREATE POLICY "Tenants can view their own categories" 
ON public.categories FOR SELECT 
USING (tenant_id = auth.uid());

CREATE POLICY "Tenants can insert their own categories" 
ON public.categories FOR INSERT 
WITH CHECK (tenant_id = auth.uid());

CREATE POLICY "Tenants can update their own categories" 
ON public.categories FOR UPDATE 
USING (tenant_id = auth.uid())
WITH CHECK (tenant_id = auth.uid());

CREATE POLICY "Tenants can delete their own categories"
ON public.categories FOR DELETE
USING (tenant_id = auth.uid());

-- ====================================================================
-- STEP 4: RLS POLICIES FOR TRANSACTIONS TABLE
-- ====================================================================
-- Kebijakan Otorisasi Baca Data (SELECT)
CREATE POLICY "Tenants can view their own transactions" 
ON public.transactions FOR SELECT 
USING (tenant_id = auth.uid());

-- Kebijakan Otorisasi Tambah Data (INSERT)
CREATE POLICY "Tenants can insert their own transactions" 
ON public.transactions FOR INSERT 
WITH CHECK (tenant_id = auth.uid());

-- Kebijakan Otorisasi Perbarui Data (UPDATE)
CREATE POLICY "Tenants can update their own transactions" 
ON public.transactions FOR UPDATE 
USING (tenant_id = auth.uid())
WITH CHECK (tenant_id = auth.uid());

-- Kebijakan Otorisasi Hapus Data (DELETE)
CREATE POLICY "Tenants can delete their own transactions" 
ON public.transactions FOR DELETE 
USING (tenant_id = auth.uid());
