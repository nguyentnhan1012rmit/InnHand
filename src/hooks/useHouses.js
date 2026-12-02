import { useState, useEffect, useCallback } from 'react';
import { db } from '../firebaseConfig';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';

/**
 * Custom hook to fetch boarding houses owned by the current user.
 * Replaces duplicated fetchHouses logic across BillingCalculator,
 * InvoiceManager, ManageBoardingHouse, and Dashboard.
 *
 * @returns {{ houses, setHouses, loadingHouses, refetchHouses }}
 */
export function useHouses() {
  const { currentUser } = useAuth();
  const [houses, setHouses] = useState([]);
  const [loadingHouses, setLoadingHouses] = useState(true);

  const fetchHouses = useCallback(async () => {
    if (!currentUser) {
      setHouses([]);
      setLoadingHouses(false);
      return;
    }
    try {
      setLoadingHouses(true);
      const q = query(
        collection(db, 'boarding_houses'),
        where('ownerId', '==', currentUser.uid)
      );
      const snapshot = await getDocs(q);
      const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setHouses(data);
    } catch (error) {
      console.error('Lỗi tải danh sách nhà:', error);
    } finally {
      setLoadingHouses(false);
    }
  }, [currentUser]);

  useEffect(() => {
    fetchHouses();
  }, [fetchHouses]);

  return { houses, setHouses, loadingHouses, refetchHouses: fetchHouses };
}
