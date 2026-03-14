import { 
  doc, 
  setDoc, 
  getDoc, 
  collection, 
  query, 
  where, 
  getDocs, 
  addDoc, 
  updateDoc, 
  serverTimestamp, 
  increment,
  runTransaction,
  orderBy,
  limit,
  getDocFromServer
} from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { User, Community, LoyaltyCard, Reward } from '../types';

// Error handling helper as per guidelines
enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Test connection helper
export async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if(error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration.");
    }
  }
}

export const syncUserWithFirestore = async (uid: string, name: string, email: string, role: string, inviteCode?: string) => {
  const path = `users/${uid}`;
  try {
    const userDoc = await getDoc(doc(db, 'users', uid));
    
    if (!userDoc.exists()) {
      const userData = {
        uid,
        name,
        email,
        role,
        createdAt: serverTimestamp()
      };
      await setDoc(doc(db, 'users', uid), userData);
      
      if (inviteCode) {
        await joinCommunity(uid, inviteCode);
      }
      
      return { id: uid, ...userData };
    }
    
    return { id: uid, ...userDoc.data() } as User;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

export const createCommunity = async (instructorId: string, name: string, description: string) => {
  const path = 'communities';
  try {
    const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    const communityData = {
      name,
      description,
      inviteCode,
      instructorId,
      createdAt: serverTimestamp()
    };
    const docRef = await addDoc(collection(db, 'communities'), communityData);
    
    // Also add instructor as a member
    await addDoc(collection(db, 'memberships'), {
      userId: instructorId,
      communityId: docRef.id,
      joinedAt: serverTimestamp()
    });
    
    return { id: docRef.id, invite_code: inviteCode };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
};

export const getCommunities = async (userId: string, role: string) => {
  const path = role === 'instructor' ? 'communities' : 'memberships';
  try {
    if (role === 'instructor') {
      const q = query(collection(db, 'communities'), where('instructorId', '==', userId));
      const snapshot = await getDocs(q);
      const communities = [];
      for (const doc of snapshot.docs) {
        const data = doc.data();
        // Get member count
        const mq = query(collection(db, 'memberships'), where('communityId', '==', doc.id));
        const mSnapshot = await getDocs(mq);
        communities.push({
          id: doc.id,
          name: data.name,
          description: data.description,
          invite_code: data.inviteCode,
          instructor_id: data.instructorId,
          member_count: mSnapshot.size
        });
      }
      return communities;
    } else {
      const q = query(collection(db, 'memberships'), where('userId', '==', userId));
      const snapshot = await getDocs(q);
      const communities = [];
      for (const mDoc of snapshot.docs) {
        const communityId = mDoc.data().communityId;
        const cDoc = await getDoc(doc(db, 'communities', communityId));
        if (cDoc.exists()) {
          const data = cDoc.data();
          const mq = query(collection(db, 'memberships'), where('communityId', '==', communityId));
          const mSnapshot = await getDocs(mq);
          communities.push({
            id: cDoc.id,
            name: data.name,
            description: data.description,
            invite_code: data.inviteCode,
            instructor_id: data.instructorId,
            member_count: mSnapshot.size
          });
        }
      }
      return communities;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
};

export const joinCommunity = async (userId: string, inviteCode: string) => {
  const path = 'communities';
  try {
    const q = query(collection(db, 'communities'), where('inviteCode', '==', inviteCode));
    const snapshot = await getDocs(q);
    if (snapshot.empty) throw new Error("Grupo não encontrado");
    
    const communityId = snapshot.docs[0].id;
    
    // Check if already member
    const mq = query(collection(db, 'memberships'), 
      where('userId', '==', userId), 
      where('communityId', '==', communityId)
    );
    const mSnapshot = await getDocs(mq);
    if (!mSnapshot.empty) throw new Error("Já és membro deste grupo");
    
    await addDoc(collection(db, 'memberships'), {
      userId,
      communityId,
      joinedAt: serverTimestamp()
    });
    
    return { success: true, communityId };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

export const createCard = async (communityId: string, cardData: any) => {
  const path = 'loyalty_cards';
  try {
    const docRef = await addDoc(collection(db, 'loyalty_cards'), {
      ...cardData,
      communityId,
      createdAt: serverTimestamp()
    });
    return { id: docRef.id };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
};

export const getCommunityCards = async (communityId: string) => {
  const path = `loyalty_cards`;
  try {
    const q = query(collection(db, 'loyalty_cards'), where('communityId', '==', communityId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
};

export const getStudentCards = async (userId: string) => {
  const path = 'memberships';
  try {
    const q = query(collection(db, 'memberships'), where('userId', '==', userId));
    const snapshot = await getDocs(q);
    const allCards: any[] = [];
    
    for (const mDoc of snapshot.docs) {
      const communityId = mDoc.data().communityId;
      const cDoc = await getDoc(doc(db, 'communities', communityId));
      const communityName = cDoc.exists() ? cDoc.data()?.name : 'Grupo';
      
      const cq = query(collection(db, 'loyalty_cards'), where('communityId', '==', communityId));
      const cSnapshot = await getDocs(cq);
      
      for (const cardDoc of cSnapshot.docs) {
        const cardId = cardDoc.id;
        const userCardId = `${userId}_${cardId}`;
        const ucDoc = await getDoc(doc(db, 'user_cards', userCardId));
        
        const cardData = cardDoc.data();
        allCards.push({
          id: cardId,
          community_id: communityId,
          community_name: communityName,
          title: cardData.title,
          total_stamps: cardData.totalStamps,
          reward: cardData.reward,
          color: cardData.color,
          icon: cardData.icon,
          stamps_collected: ucDoc.exists() ? ucDoc.data()?.stampsCollected : 0,
          completed: ucDoc.exists() ? ucDoc.data()?.completed : false
        });
      }
    }
    return allCards;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
};

export const addStamp = async (instructorId: string, studentId: string, cardId: string) => {
  const userCardId = `${studentId}_${cardId}`;
  const path = `user_cards/${userCardId}`;
  try {
    await runTransaction(db, async (transaction) => {
      const cardDoc = await transaction.get(doc(db, 'loyalty_cards', cardId));
      if (!cardDoc.exists()) throw new Error("Cartão não encontrado");
      const card = cardDoc.data();
      
      const ucDoc = await transaction.get(doc(db, 'user_cards', userCardId));
      let stampsCollected = 1;
      let completed = false;
      
      if (!ucDoc.exists()) {
        transaction.set(doc(db, 'user_cards', userCardId), {
          userId: studentId,
          cardId: cardId,
          communityId: card.communityId,
          stampsCollected: 1,
          completed: false,
          updatedAt: serverTimestamp()
        });
      } else {
        const ucData = ucDoc.data();
        if (ucData.completed) throw new Error("Cartão já completado");
        stampsCollected = ucData.stampsCollected + 1;
        transaction.update(doc(db, 'user_cards', userCardId), {
          stampsCollected: increment(1),
          updatedAt: serverTimestamp()
        });
      }
      
      // Add stamp record
      const stampRef = doc(collection(db, 'stamps'));
      transaction.set(stampRef, {
        userCardId,
        instructorId,
        createdAt: serverTimestamp()
      });
      
      if (stampsCollected >= card.totalStamps) {
        transaction.update(doc(db, 'user_cards', userCardId), { completed: true });
        // Create reward
        const rewardRef = doc(collection(db, 'rewards'));
        transaction.set(rewardRef, {
          userId: studentId,
          cardId: cardId,
          communityId: card.communityId,
          rewardType: card.reward,
          qrToken: rewardRef.id, // Using doc ID as token for simplicity
          status: 'available',
          createdAt: serverTimestamp()
        });
      }
    });
    return { success: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

export const redeemReward = async (instructorId: string, qrToken: string) => {
  const path = `rewards/${qrToken}`;
  try {
    const rewardDoc = await getDoc(doc(db, 'rewards', qrToken));
    if (!rewardDoc.exists()) throw new Error("Prémio não encontrado");
    const reward = rewardDoc.data();
    if (reward.status === 'redeemed') throw new Error("Prémio já resgatado");
    
    await updateDoc(doc(db, 'rewards', qrToken), {
      status: 'redeemed',
      redeemedByInstructor: instructorId,
      redeemedAt: serverTimestamp()
    });
    
    return { success: true, reward: reward.rewardType };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

export const getStudentRewards = async (userId: string) => {
  const path = 'rewards';
  try {
    const q = query(collection(db, 'rewards'), where('userId', '==', userId), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    const rewards = [];
    for (const rDoc of snapshot.docs) {
      const data = rDoc.data();
      const cardDoc = await getDoc(doc(db, 'loyalty_cards', data.cardId));
      const communityDoc = await getDoc(doc(db, 'communities', data.communityId));
      
      rewards.push({
        id: rDoc.id,
        ...data,
        card_title: cardDoc.exists() ? cardDoc.data()?.title : 'Cartão',
        community_name: communityDoc.exists() ? communityDoc.data()?.name : 'Grupo',
        created_at: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString()
      });
    }
    return rewards;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
};

export const getInstructorStats = async (instructorId: string) => {
  const path = 'communities';
  try {
    // Total students across all instructor's communities
    const cq = query(collection(db, 'communities'), where('instructorId', '==', instructorId));
    const cSnapshot = await getDocs(cq);
    const communityIds = cSnapshot.docs.map(d => d.id);
    
    let totalStudents = 0;
    if (communityIds.length > 0) {
      const mq = query(collection(db, 'memberships'), where('communityId', 'in', communityIds));
      const mSnapshot = await getDocs(mq);
      const studentIds = new Set(mSnapshot.docs.map(d => d.data().userId));
      totalStudents = studentIds.size;
    }
    
    const sq = query(collection(db, 'stamps'), where('instructorId', '==', instructorId));
    const sSnapshot = await getDocs(sq);
    
    const rq = query(collection(db, 'rewards'), where('redeemedByInstructor', '==', instructorId));
    const rSnapshot = await getDocs(rq);
    
    const recentStampsQ = query(
      collection(db, 'stamps'), 
      where('instructorId', '==', instructorId), 
      orderBy('createdAt', 'desc'), 
      limit(10)
    );
    const rsSnapshot = await getDocs(recentStampsQ);
    const recentActivity = [];
    
    for (const sDoc of rsSnapshot.docs) {
      const sData = sDoc.data();
      const ucDoc = await getDoc(doc(db, 'user_cards', sData.userCardId));
      if (ucDoc.exists()) {
        const ucData = ucDoc.data();
        const uDoc = await getDoc(doc(db, 'users', ucData.userId));
        const lDoc = await getDoc(doc(db, 'loyalty_cards', ucData.cardId));
        recentActivity.push({
          created_at: sData.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
          student_name: uDoc.exists() ? uDoc.data()?.name : 'Estudante',
          card_title: lDoc.exists() ? lDoc.data()?.title : 'Cartão'
        });
      }
    }
    
    return {
      totalStudents: { count: totalStudents },
      totalStamps: { count: sSnapshot.size },
      redeemedRewards: { count: rSnapshot.size },
      recentActivity
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
};
