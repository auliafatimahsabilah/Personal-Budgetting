import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';

export const useTransactions = () => {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch transactions with categories data join
  const fetchTransactions = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const { data, error: fetchErr } = await supabase
        .from('transactions')
        .select(`
          *,
          categories (
            id,
            name,
            type,
            budget_limit
          )
        `)
        .order('transaction_date', { ascending: false });

      if (fetchErr) throw fetchErr;
      setTransactions(data || []);
    } catch (err) {
      console.error('Error fetching transactions:', err.message);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Add a new transaction
  const addTransaction = async ({ categoryId, amount, transactionDate, description }) => {
    if (!user) return { data: null, error: 'Unauthorized' };
    setError(null);
    try {
      const { data, error: insertErr } = await supabase
        .from('transactions')
        .insert([{
          tenant_id: user.id, // Enforce multi-tenancy tenant_id
          category_id: categoryId,
          amount: parseFloat(amount),
          transaction_date: transactionDate,
          description: description || ''
        }])
        .select(`
          *,
          categories (
            id,
            name,
            type,
            budget_limit
          )
        `)
        .single();

      if (insertErr) throw insertErr;
      setTransactions(prev => [data, ...prev]);
      return { data, error: null };
    } catch (err) {
      console.error('Error adding transaction:', err.message);
      setError(err.message);
      return { data: null, error: err.message };
    }
  };

  // Update an existing transaction
  const updateTransaction = async (id, { categoryId, amount, transactionDate, description }) => {
    if (!user) return { data: null, error: 'Unauthorized' };
    setError(null);
    try {
      const { data, error: updateErr } = await supabase
        .from('transactions')
        .update({
          category_id: categoryId,
          amount: parseFloat(amount),
          transaction_date: transactionDate,
          description: description || ''
        })
        .eq('id', id)
        .eq('tenant_id', user.id) // Enforce security on client queries
        .select(`
          *,
          categories (
            id,
            name,
            type,
            budget_limit
          )
        `)
        .single();

      if (updateErr) throw updateErr;
      setTransactions(prev => prev.map(t => t.id === id ? data : t));
      return { data, error: null };
    } catch (err) {
      console.error('Error updating transaction:', err.message);
      setError(err.message);
      return { data: null, error: err.message };
    }
  };

  // Delete a transaction
  const deleteTransaction = async (id) => {
    if (!user) return { error: 'Unauthorized' };
    setError(null);
    try {
      const { error: deleteErr } = await supabase
        .from('transactions')
        .delete()
        .eq('id', id)
        .eq('tenant_id', user.id); // Enforce security on client queries

      if (deleteErr) throw deleteErr;
      setTransactions(prev => prev.filter(t => t.id !== id));
      return { error: null };
    } catch (err) {
      console.error('Error deleting transaction:', err.message);
      setError(err.message);
      return { error: err.message };
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  return {
    transactions,
    loading,
    error,
    refresh: fetchTransactions,
    addTransaction,
    updateTransaction,
    deleteTransaction
  };
};
