import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  ScrollView,
  Platform,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import React, {useEffect, useState, useCallback, useMemo} from 'react';
import CardStack from '../components/cards/cardStack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {colors} from '../theme/colors';
import {typography} from '../theme/typography';
import ServiceCard from '../components/cards/serviceCard';
import DescriptiveCard from '../components/cards/descriptiveCard';
import ReferralImage from '../../assets/serviceCard/referral.png';
import ShareImage from '../../assets/serviceCard/share.png';
// Add NFC card image - you'll need to add this image to your assets
import NFCImage from '../../assets/serviceCard/event.png'; // Create this image
import {useNavigation} from '@react-navigation/native';
import {useDispatch, useSelector} from 'react-redux';
import {getHome} from '../redux/slices/user/homeSlices';
import {useFocusEffect} from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import logger from '../utils/logger';
import BetaTag from '../components/BetaTag';
import ProfileCompletionCard from '../components/account/ProfileCompletionCard';

const {width, height} = Dimensions.get('window');



const Home = () => {
  const dispatch = useDispatch();
  const navigation = useNavigation();
  
  // State to store partner_id from AsyncStorage
  const [partnerIdFromAsync, setPartnerIdFromAsync] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [partnerIdInitialized, setPartnerIdInitialized] = useState(false);

  const homeData =
    useSelector(state => state?.homeData?.data?.result?.data) ?? {};

  const homeLoading = useSelector(state => state?.homeData?.loading);
  
  // Get partner_id from Redux store (assuming it's stored in user or auth slice)
  // Adjust the path according to your Redux store structure
  const partnerIdFromRedux = useSelector(state => state?.login?.data?.result?.partner_id || state?.register.data?.result?.partner_id);
  console.log('partnerIdFromRedux', partnerIdFromRedux);
  

  // Function to save partner_id to AsyncStorage
  const savePartnerIdToStorage = useCallback(async (partnerId) => {
    try {
      await AsyncStorage.setItem('partner_id', partnerId.toString());
      console.log('Partner ID saved to AsyncStorage:', partnerId);
    } catch (error) {
      console.error('Error saving partner_id to AsyncStorage:', error);
    }
  }, []);

  // Function to get partner_id from AsyncStorage
  const getPartnerIdFromStorage = useCallback(async () => {
    try {
      const partnerId = await AsyncStorage.getItem('partner_id');
      if (partnerId) {
        setPartnerIdFromAsync(parseInt(partnerId));
        return parseInt(partnerId);
      }
      return null;
    } catch (error) {
      console.error('Error getting partner_id from AsyncStorage:', error);
      setPartnerIdFromAsync(null);
      return null;
    }
  }, []);

  // Initialize partner_id: prioritize Redux, then AsyncStorage
  const initializePartnerId = useCallback(async () => {
    try {
      let finalPartnerId = null;

      // First priority: Redux store (for initial login/register)
      if (partnerIdFromRedux) {
        finalPartnerId = partnerIdFromRedux;
        console.log('Using partner_id from Redux:', finalPartnerId);
        
        // Save to AsyncStorage for future use
        await savePartnerIdToStorage(finalPartnerId);
        setPartnerIdFromAsync(finalPartnerId);
      } else {
        // Second priority: AsyncStorage (for subsequent uses)
        const storedPartnerId = await getPartnerIdFromStorage();
        if (storedPartnerId) {
          finalPartnerId = storedPartnerId;
          console.log('Using partner_id from AsyncStorage:', finalPartnerId);
        }
      }

      setPartnerIdInitialized(true);
      return finalPartnerId;
    } catch (error) {
      console.error('Error initializing partner_id:', error);
      setPartnerIdInitialized(true);
      return null;
    }
  }, [partnerIdFromRedux, getPartnerIdFromStorage, savePartnerIdToStorage]);

  // Initialize partner_id on component mount
  useEffect(() => {
    initializePartnerId();
  }, [initializePartnerId]);

  // Update AsyncStorage when Redux partner_id changes (on new login)
  useEffect(() => {
    if (partnerIdFromRedux && partnerIdFromRedux !== partnerIdFromAsync) {
      console.log('Redux partner_id changed, updating AsyncStorage');
      savePartnerIdToStorage(partnerIdFromRedux);
      setPartnerIdFromAsync(partnerIdFromRedux);
    }
  }, [partnerIdFromRedux, partnerIdFromAsync, savePartnerIdToStorage]);

  // Memoized computation to check if business profiles exist and have data
  const hasBusinessProfiles = useMemo(() => {
    return (
      homeData?.business_profiles &&
      Array.isArray(homeData.business_profiles) &&
      homeData.business_profiles.length > 0
    );
  }, [homeData?.business_profiles]);

  // Memoized computation for events
  const hasEvents = useMemo(() => {
    return (
      homeData?.events &&
      Array.isArray(homeData.events) &&
      homeData.events.length > 0
    );
  }, [homeData?.events]);

  // Get the current partner_id (prioritize Redux, fallback to AsyncStorage)
  const getCurrentPartnerId = useCallback(() => {
    // First priority: Redux store
    if (partnerIdFromRedux) {
      return partnerIdFromRedux;
    }
    
    // Second priority: AsyncStorage
    if (partnerIdFromAsync) {
      return partnerIdFromAsync;
    }
    
    return null;
  }, [partnerIdFromRedux, partnerIdFromAsync]);

  // Function to fetch home data
  const fetchHomeData = useCallback(() => {
    const partner_id = getCurrentPartnerId();
    
    if (partner_id) {
      console.log('Fetching home data with partner_id:', partner_id);
      dispatch(getHome({partner_id}));
    } else {
      console.log('No partner_id available for fetching home data');
    }
  }, [dispatch, getCurrentPartnerId]);

  // Fetch data on screen focus - only when partner_id is available and initialized
  useFocusEffect(
    useCallback(() => {
      if (partnerIdInitialized && getCurrentPartnerId()) {
        fetchHomeData();
      }
    }, [fetchHomeData, partnerIdInitialized, getCurrentPartnerId]),
  );

  // Stop refreshing indicator when data loading is complete
  useEffect(() => {
    if (!homeLoading && refreshing) {
      setRefreshing(false);
    }
  }, [homeLoading, refreshing]);

  // No longer needed - removed setIsHomeData state

  const handlePress = id => {
    navigation.navigate('EventDetail', {eventId: id});
  };

  // Pull-to-refresh handler
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchHomeData();
  }, [fetchHomeData]);


  // Premium section header component
  const SectionHeader = ({title, subtitle, icon}) => (
    <View style={styles.sectionHeaderContainer}>
      <LinearGradient
        colors={['rgba(255, 215, 0, 0.1)', 'transparent']}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 0}}
        style={styles.sectionHeaderGradient}
      />
      <View style={styles.sectionHeaderContent}>
        <View style={styles.sectionTitleContainer}>
          <Text style={styles.sectionTitle}>{title}</Text>
          {subtitle && <Text style={styles.sectionSubtitle}>{subtitle}</Text>}
        </View>
        {icon && <View style={styles.sectionIcon}>{icon}</View>}
      </View>
      <View style={styles.sectionDivider} />
    </View>
  );

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.screenContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.gold}
            colors={[colors.gold, colors.accent]}
            progressBackgroundColor={colors.surface}
          />
        }
      >
      {/* Hero Section - Card Stack */}
      <View style={styles.heroSection}>
        <GestureHandlerRootView style={styles.cardStackContainer}>
          <CardStack cardData={homeData} />
        </GestureHandlerRootView>
      </View>

      <ProfileCompletionCard
        partner={homeData?.partner}
        onPress={() => navigation.navigate('Profile')}
      />

      {/* AI Scanner Hero Section */}
      <View style={styles.contentSection}>
        <View style={styles.aiScannerHero}>
          <LinearGradient
            colors={[colors.primary, '#4A5568']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={styles.aiScannerGradient}
          >
            <View style={styles.aiScannerContent}>
              <View style={styles.aiScannerHeader}>
                {/* <Text style={styles.aiScannerIcon}>🤖</Text> */}
                <View style={styles.aiScannerTitleContainer}>
                  <View style={styles.aiScannerTitleRow}>
                    <Text style={styles.aiScannerTitle}>AI Business Card Scanner</Text>
                    <BetaTag 
                      size="medium" 
                      variant="white" 
                      style={styles.aiScannerBetaTag}
                    />
                  </View>
                  <Text style={styles.aiScannerSubtitle}>Scan & save contacts instantly</Text>
                </View>
              </View>
              
              <View style={styles.aiFeatureHighlights}>
                <View style={styles.aiFeatureItem}>
                  <Text style={styles.aiFeatureIcon}>⚡</Text>
                  <Text style={styles.aiFeatureText}>Instant extraction</Text>
                </View>
                <View style={styles.aiFeatureItem}>
                  <Text style={styles.aiFeatureIcon}>🎯</Text>
                  <Text style={styles.aiFeatureText}>Smart detection</Text>
                </View>
                {/* <View style={styles.aiFeatureItem}>
                  <Text style={styles.aiFeatureIcon}>📱</Text>
                  <Text style={styles.aiFeatureText}>Easy scanning</Text>
                </View> */}
              </View>

              <TouchableOpacity 
                style={styles.aiScannerButton}
                onPress={() => {
                  logger.navigation.navigate('Home', 'Contacts', { openManualContact: true });
                  // Navigate to the Contacts tab and pass parameters to the Contact screen
                  navigation.navigate('Contacts', { 
                    screen: 'Contact', 
                    params: { openManualContact: true } 
                  });
                }}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={[colors.gold, '#F59E0B']}
                  start={{x: 0, y: 0}}
                  end={{x: 1, y: 0}}
                  style={styles.aiScannerButtonGradient}
                >
                  {/* <Text style={styles.aiScannerButtonIcon}>📸</Text> */}
                  <Text style={styles.aiScannerButtonText}>Scan Business Card Now</Text>
                  {/* <Text style={styles.aiScannerButtonArrow}>→</Text> */}
                </LinearGradient>
              </TouchableOpacity>

              <Text style={styles.aiScannerFooter}>
                Works with any business card
              </Text>
            </View>
          </LinearGradient>
        </View>
      </View>

      {/* Services Section - Updated with NFC Card */}
      <View style={styles.contentSection}>
        <SectionHeader 
          title="Services" 
          subtitle="Manage your business tools & products"
        />
        
        <View style={styles.servicesGrid}>
          <View style={styles.serviceRow}>
            <ServiceCard
              title={'My Referral'}
              image={ReferralImage}
              onPress={() => {
                navigation.navigate('Referral');
              }}
              disabled={!hasBusinessProfiles}
            />
            <ServiceCard
              title={'Share My Business'}
              image={ShareImage}
              onPress={() => {
                navigation.navigate('GenerateQR');
              }}
              disabled={!hasBusinessProfiles}
            />
          </View>
          
          {/* Second row with NFC Card */}
          <View style={[styles.serviceRow, styles.nfcCardRow]}>
            <ServiceCard
              title={'NFC Business Card'}
              subtitle={'Buy Now'}
              image={NFCImage}
              onPress={() => {
                navigation.navigate('NFCCardPage');
              }}
              style={styles.nfcCard}
              isNew={true}
            />
          </View>
        </View>
      </View>

      {/* Events Section */}
      <View style={styles.contentSection}>
        <SectionHeader 
          title="Upcoming Events" 
          subtitle={hasEvents ? `${homeData?.events?.length} events found` : "Stay tuned for updates"}
        />
        
        <View style={styles.eventsContainer}>
          {hasEvents ? (
            <ScrollView
              horizontal={true}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.eventsScrollContent}
              style={styles.eventsScroll}
              decelerationRate="normal"
              pagingEnabled={false}
              scrollEventThrottle={16}
              bounces={true}
              bouncesZoom={false}
            >
              {homeData?.events.map((card, index) => (
                <View key={card.id || index} style={styles.eventCardContainer}>
                  <DescriptiveCard
                    title={card.name}
                    date={card.event_date}
                    description={card.description}
                    onPress={() => handlePress(card.id)}
                    priority={index === 0 ? 'high' : index === 1 ? 'medium' : 'normal'}
                  />
                </View>
              ))}
            </ScrollView>
          ) : (
            <View style={styles.emptyEventsContainer}>
              <LinearGradient
                colors={['rgba(146, 141, 171, 0.1)', 'rgba(146, 141, 171, 0.05)']}
                style={styles.emptyEventsGradient}
              >
                <View style={styles.emptyEventsIcon}>
                  <Text style={styles.emptyEventsIconText}>📅</Text>
                </View>
                <Text style={styles.emptyEventsTitle}>No Events Scheduled</Text>
                <Text style={styles.emptyEventsSubtitle}>
                  Check back later for upcoming events and announcements
                </Text>
              </LinearGradient>
            </View>
          )}
        </View>
      </View>

        {/* Bottom spacing for better scroll experience */}
        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  screenContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  heroSection: {
    height: Platform.OS === 'ios' ? height * 0.4 : height * 0.4,
    marginBottom: 25,
  },
  cardStackContainer: {
    flex: 1,
  },
  contentSection: {
    marginBottom: 32,
  },
  sectionHeaderContainer: {
    marginHorizontal: 16,
    marginBottom: 20,
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 12,
  },
  sectionHeaderGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sectionHeaderContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'rgba(42, 42, 42, 0.7)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  sectionTitleContainer: {
    flex: 1,
  },
  sectionTitle: {
    ...typography.heading,
    fontSize: 22,
    fontWeight: '700',
    color: colors.text_color_1,
    letterSpacing: 0.5,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  sectionSubtitle: {
    ...typography.body2,
    fontSize: 13,
    color: colors.text_color_2,
    marginTop: 4,
    opacity: 0.8,
    letterSpacing: 0.3,
  },
  sectionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.2)',
  },
  sectionDivider: {
    position: 'absolute',
    bottom: 0,
    left: 20,
    right: 20,
    height: 1,
    backgroundColor: 'rgba(255, 215, 0, 0.3)',
  },
  servicesGrid: {
    paddingHorizontal: 16,
    gap: 16,
  },
  serviceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 16,
  },
  nfcCardRow: {
    justifyContent: 'center',
  },
  nfcCard: {
    flex: 1,
    maxWidth: width * 0.7,
    // borderWidth: 2,
    // borderColor: colors.gold,
    // shadowColor: colors.gold,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  eventsContainer: {
    minHeight: 220,
  },
  eventsScroll: {
    flexGrow: 0,
  },
  eventsScrollContent: {
    paddingLeft: 16,
    paddingRight: 16,
    alignItems: 'flex-start',
  },
  eventCardContainer: {
    marginRight: 34,
    width: width * 0.85, // Slightly smaller for better fit
  },
  emptyEventsContainer: {
    marginHorizontal: 16,
    borderRadius: 16,
    overflow: 'hidden',
  },
  emptyEventsGradient: {
    paddingVertical: 40,
    paddingHorizontal: 24,
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(146, 141, 171, 0.2)',
  },
  emptyEventsIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(146, 141, 171, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(146, 141, 171, 0.2)',
  },
  emptyEventsIconText: {
    fontSize: 24,
  },
  emptyEventsTitle: {
    ...typography.heading,
    fontSize: 18,
    fontWeight: '600',
    color: colors.text_color_1,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyEventsSubtitle: {
    ...typography.body2,
    fontSize: 14,
    color: colors.text_color_2,
    textAlign: 'center',
    lineHeight: 20,
    opacity: 0.8,
    maxWidth: 280,
  },
  bottomSpacer: {
    height: 20,
  },
  // AI Scanner Hero Section Styles
  aiScannerHero: {
    marginHorizontal: 16,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: colors.primary,
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 12,
  },
  aiScannerGradient: {
    borderRadius: 20,
  },
  aiScannerContent: {
    padding: 24,
  },
  aiScannerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  aiScannerIcon: {
    fontSize: 36,
    marginRight: 16,
  },
  aiScannerTitleContainer: {
    flex: 1,
  },
  aiScannerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  aiScannerBetaTag: {
    marginTop: 2,
  },
  aiScannerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  aiScannerSubtitle: {
    fontSize: 14,
    color: '#FFFFFF',
    opacity: 0.9,
    lineHeight: 20,
  },
  aiFeatureHighlights: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  aiFeatureItem: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  aiFeatureIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  aiFeatureText: {
    fontSize: 12,
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: '500',
    opacity: 0.9,
  },
  aiScannerButton: {
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: colors.gold,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  aiScannerButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 16,
  },
  aiScannerButtonIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  aiScannerButtonText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: colors.text_color_1,
    textAlign: 'center',
  },
  aiScannerButtonArrow: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text_color_1,
    marginLeft: 8,
  },
  aiScannerFooter: {
    fontSize: 12,
    color: '#FFFFFF',
    textAlign: 'center',
    opacity: 0.7,
    lineHeight: 16,
  },
});

export default Home;