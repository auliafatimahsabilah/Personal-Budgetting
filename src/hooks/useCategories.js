import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';

export const useCategories = () => {
  const { user } = useAuth();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch categories
  const fetchCategories = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const { data, error: fetchErr } = await supabase
        .from('categories')
        .select('*')
        .order('name', { ascending: true });

      if (fetchErr) throw fetchErr;
      setCategories(data || []);
    } catch (err) {
      console.error('Error fetching categories:', err.message);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Insert a new category
  const addCategory = async (name, type, budgetLimit = null) => {
    if (!user) return { data: null, error: 'Unauthorized' };
    setError(null);
    try {
      const { data, error: insertErr } = await supabase
        .from('categories')
        .insert([{
          tenant_id: user.id, // Enforce tenant isolation
          name,
          type,
          budget_limit: budgetLimit ? parseFloat(budgetLimit) : null
        }])
        .select()
        .single();

      if (insertErr) throw insertErr;
      setCategories(prev => [...prev, data]);
      return { data, error: null };
    } catch (err) {
      console.error('Error adding category:', err.message);
      setError(err.message);
      return { data: null, error: err.message };
    }
  };

  // Update category (e.g., budget limit or name)
  const updateCategory = async (id, updates) => {
    if (!user) return { data: null, error: 'Unauthorized' };
    setError(null);
    try {
      const { data, error: updateErr } = await supabase
        .from('categories')
        .update({
          name: updates.name,
          budget_limit: updates.budgetLimit !== undefined ? parseFloat(updates.budgetLimit) : undefined
        })
        .eq('id', id)
        .eq('tenant_id', user.id) // Enforce security on client queries
        .select()
        .single();

      if (updateErr) throw updateErr;
      setCategories(prev => prev.map(c => c.id === id ? data : c));
      return { data, error: null };
    } catch (err) {
      console.error('Error updating category:', err.message);
      setError(err.message);
      return { data: null, error: err.message };
    }
  };

  // Delete category
  const deleteCategory = async (id) => {
    if (!user) return { error: 'Unauthorized' };
    setError(null);
    try {
      const { error: deleteErr } = await supabase
        .from('categories')
        .delete()
        .eq('id', id)
        .eq('tenant_id', user.id); // Enforce security on client queries

      if (deleteErr) throw deleteErr;
      setCategories(prev => prev.filter(c => c.id !== id));
      return { error: null };
    } catch (err) {
      console.error('Error deleting category:', err.message);
      setError(err.message);
      return { error: err.message };
    }
  };

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  return {
    categories,
    loading,
    error,
    refresh: fetchCategories,
    addCategory,
    updateCategory,
    deleteCategory
  };
};
