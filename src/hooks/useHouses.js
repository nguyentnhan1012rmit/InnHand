import { useState, useEffect } from 'react';
import { db } from '../firebaseConfig';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';

/**
 * Custom hook to fetch boarding houses owned by the current user.
 * Replaces duplicated fetchHouses logic across BillingCalculator,
 * InvoiceManager, and ManageBoardingHouse.
 *
 * @returns {{ houses, setHouses, loadingHouses }}
 */
export function useHouses() {
  const { currentUser } = useAuth();
  const [houses, setHouses] = useState([]);
  const [loadingHouses, setLoadingHouses] = useState(true);

  useEffect(() => {
    const fetchHouses = async () => {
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
    };
    fetchHouses();
  }, [currentUser]);

  /**
   * Manually refetch houses (useful after create/delete operations)
   */
  const refetchHouses = async () => {
    if (!currentUser) return;
    try {
      const q = query(
        collection(db, 'boarding_houses'),
        where('ownerId', '==', currentUser.uid)
      );
      const snapshot = await getDocs(q);
      const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setHouses(data);
    } catch (error) {
      console.error('Lỗi refetch nhà:', error);
    }
  };

  return { houses, setHouses, loadingHouses, refetchHouses };
}
