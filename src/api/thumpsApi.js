// RTK Query API for the Version 2 routes (plans, orders, invoices, ...).
// Each call goes through `rpc` (tokens, refresh, plan prompts) and
// `normalizeResult`, so screens only see `data` or `{message, errorCode}`.

import {createApi} from '@reduxjs/toolkit/query/react';
import {rpc} from './apiClient';
import {ENDPOINTS} from './endpoints';
import {normalizeResult} from './normalize';

const rpcBaseQuery = async ({path, params = {}}) => {
  try {
    const result = await rpc(path, params);
    const {ok, data, message, errorCode, raw} = normalizeResult(result);
    if (!ok) {
      return {
        error: {
          message: message || 'Something went wrong. Please try again.',
          errorCode,
          data: raw?.data,
        },
      };
    }
    return {data: {data, message, raw}};
  } catch (e) {
    return {
      error: {
        message: e?.message || 'Something went wrong. Please try again.',
        errorCode: e?.errorCode || 'network',
      },
    };
  }
};

const PAGE_SIZE = 20;
const HISTORY_PAGE_SIZE = 50;

export const thumpsApi = createApi({
  reducerPath: 'thumpsApi',
  baseQuery: rpcBaseQuery,
  tagTypes: ['Subscription', 'Orders', 'Invoices', 'Profile', 'Points', 'Withdrawals', 'NfcCards', 'Businesses', 'Notifications', 'Event', 'Tickets'],
  endpoints: build => ({
    // 2.8 Plans
    getPlans: build.query({
      query: () => ({path: ENDPOINTS.PLANS}),
      transformResponse: ({data}) => data || [],
    }),
    getMySubscription: build.query({
      query: () => ({path: ENDPOINTS.SUBSCRIPTION_MY}),
      transformResponse: ({data}) => data,
      providesTags: ['Subscription'],
    }),
    getQuote: build.query({
      query: planCode => ({
        path: ENDPOINTS.SUBSCRIPTION_QUOTE,
        params: {plan_code: planCode},
      }),
      transformResponse: ({data}) => data,
      // a quote depends on today's date and the running plan: never reuse it
      keepUnusedDataFor: 0,
    }),
    subscribe: build.mutation({
      query: planCode => ({
        path: ENDPOINTS.SUBSCRIPTION_SUBSCRIBE,
        params: {plan_code: planCode},
      }),
      transformResponse: ({data}) => data,
    }),
    setNextPlan: build.mutation({
      query: planCode => ({
        path: ENDPOINTS.SUBSCRIPTION_NEXT_PLAN,
        params: {plan_code: planCode},
      }),
      transformResponse: ({data, message}) => ({subscription: data, message}),
      invalidatesTags: ['Subscription'],
    }),

    // 2.9 Checkout, orders, invoices
    getShopProducts: build.query({
      query: () => ({path: ENDPOINTS.SHOP_PRODUCTS}),
      transformResponse: ({data}) => (data || []).filter(p => p.available),
    }),
    getWebLoginLink: build.mutation({
      // {product_code} or {next: '/my/orders'}
      query: params => ({path: ENDPOINTS.WEB_LOGIN_LINK, params}),
      transformResponse: ({data}) => data,
    }),
    getOrders: build.query({
      query: (page = 0) => ({
        path: ENDPOINTS.ORDERS,
        params: {limit: PAGE_SIZE, offset: page * PAGE_SIZE},
      }),
      transformResponse: ({data, raw}) => ({
        items: data || [],
        count: raw?.count ?? 0,
      }),
      // pages accumulate into one list
      serializeQueryArgs: ({endpointName}) => endpointName,
      merge: (current, incoming, {arg}) => {
        if (!arg) {
          return incoming;
        }
        const seen = new Set(current.items.map(o => o.id));
        current.items.push(...incoming.items.filter(o => !seen.has(o.id)));
        current.count = incoming.count;
      },
      forceRefetch: ({currentArg, previousArg}) => currentArg !== previousArg,
      providesTags: [{type: 'Orders', id: 'LIST'}],
    }),
    getOrder: build.query({
      query: orderId => ({path: ENDPOINTS.ORDER_GET(orderId)}),
      transformResponse: ({data}) => data,
      providesTags: (r, e, id) => [{type: 'Orders', id}],
    }),
    getInvoices: build.query({
      query: (page = 0) => ({
        path: ENDPOINTS.INVOICES,
        params: {limit: PAGE_SIZE, offset: page * PAGE_SIZE},
      }),
      transformResponse: ({data, raw}) => ({
        items: data || [],
        count: raw?.count ?? 0,
      }),
      serializeQueryArgs: ({endpointName}) => endpointName,
      merge: (current, incoming, {arg}) => {
        if (!arg) {
          return incoming;
        }
        const seen = new Set(current.items.map(i => i.id));
        current.items.push(...incoming.items.filter(i => !seen.has(i.id)));
        current.count = incoming.count;
      },
      forceRefetch: ({currentArg, previousArg}) => currentArg !== previousArg,
      providesTags: ['Invoices'],
    }),
    getInvoicePdf: build.mutation({
      query: invoiceId => ({path: ENDPOINTS.INVOICE_PDF(invoiceId)}),
      transformResponse: ({data}) => data,
    }),

    // 2.2 Profile (used by checkout to warn about an unverified mobile)
    getProfileCompletion: build.query({
      query: () => ({path: ENDPOINTS.PROFILE_COMPLETION}),
      transformResponse: ({data}) => data,
      providesTags: ['Profile'],
    }),
    // 2.7 Points
    getPoints: build.query({
      query: () => ({path: ENDPOINTS.POINTS}),
      transformResponse: ({data}) => data,
      providesTags: ['Points'],
    }),
    getPointsHistory: build.query({
      query: (page = 0) => ({
        path: ENDPOINTS.POINTS_HISTORY,
        params: {limit: HISTORY_PAGE_SIZE, offset: page * HISTORY_PAGE_SIZE},
      }),
      transformResponse: ({data, raw}) => ({items: data || [], count: raw?.count ?? 0}),
      serializeQueryArgs: ({endpointName}) => endpointName,
      // history rows have no id: pages are appended by position
      merge: (current, incoming, {arg}) => {
        if (!arg) {
          return incoming;
        }
        current.items.splice(arg * HISTORY_PAGE_SIZE, Infinity, ...incoming.items);
        current.count = incoming.count;
      },
      forceRefetch: ({currentArg, previousArg}) => currentArg !== previousArg,
      providesTags: ['Points'],
    }),

    // 2.10 Withdrawals
    getWithdrawals: build.query({
      query: () => ({path: ENDPOINTS.POINTS_WITHDRAWALS}),
      transformResponse: ({data}) => data || [],
      providesTags: ['Withdrawals'],
    }),
    requestWithdrawal: build.mutation({
      query: params => ({path: ENDPOINTS.POINTS_WITHDRAW, params}),
      transformResponse: ({data, message}) => ({withdrawal: data, message}),
      invalidatesTags: ['Points', 'Withdrawals', 'NfcCards', 'Businesses', 'Notifications', 'Event', 'Tickets'],
    }),

    // 2.11 NFC cards
    getNfcCards: build.query({
      query: () => ({path: ENDPOINTS.NFC_CARDS}),
      transformResponse: ({data}) => ({
        cards: data?.cards || [],
        ordered: data?.ordered || [],
        canBuy: !!data?.can_buy,
        multiBusiness: !!data?.multi_business,
        plan: data?.plan || null,
      }),
      providesTags: ['NfcCards'],
    }),
    // code: the URL read from the chip or QR, the token, or the serial
    activateNfcCard: build.mutation({
      query: code => ({path: ENDPOINTS.NFC_ACTIVATE, params: {code}}),
      transformResponse: ({data, message}) => ({card: data, message}),
      invalidatesTags: ['NfcCards'],
    }),
    setNfcCardBusinesses: build.mutation({
      query: ({cardId, businessIds}) => ({
        path: ENDPOINTS.NFC_BUSINESSES(cardId),
        params: {business_ids: businessIds},
      }),
      transformResponse: ({data, message}) => ({card: data, message}),
      invalidatesTags: ['NfcCards'],
    }),
    blockNfcCard: build.mutation({
      query: ({cardId, reason}) => ({
        path: ENDPOINTS.NFC_BLOCK(cardId),
        params: reason ? {reason} : {},
      }),
      transformResponse: ({data, message}) => ({card: data, message}),
      invalidatesTags: ['NfcCards'],
    }),
    getNfcCardTaps: build.query({
      query: cardId => ({path: ENDPOINTS.NFC_TAPS(cardId), params: {limit: 50}}),
      transformResponse: ({data}) => ({count: data?.count ?? 0, taps: data?.taps || []}),
    }),

    // 2.4 The user's own active business cards (legacy route, no partner_id)
    getMyBusinesses: build.query({
      query: () => ({path: ENDPOINTS.BUSINESS_LIST}),
      transformResponse: ({data}) => (Array.isArray(data) ? data : []),
      providesTags: ['Businesses'],
    }),

    // 2.13 Notifications
    getNotifications: build.query({
      query: (page = 0) => ({
        path: ENDPOINTS.NOTIFICATIONS,
        params: {limit: PAGE_SIZE, offset: page * PAGE_SIZE},
      }),
      transformResponse: ({data, raw}) => ({
        items: data || [],
        count: raw?.count ?? 0,
        unreadCount: raw?.unread_count ?? 0,
      }),
      serializeQueryArgs: ({endpointName}) => endpointName,
      merge: (current, incoming, {arg}) => {
        if (!arg) {
          return incoming;
        }
        const seen = new Set(current.items.map(n => n.id));
        current.items.push(...incoming.items.filter(n => !seen.has(n.id)));
        current.count = incoming.count;
        current.unreadCount = incoming.unreadCount;
      },
      forceRefetch: ({currentArg, previousArg}) => currentArg !== previousArg,
      providesTags: ['Notifications'],
    }),
    // just the badge number
    getUnreadCount: build.query({
      query: () => ({
        path: ENDPOINTS.NOTIFICATIONS,
        params: {limit: 1, unread_only: true},
      }),
      transformResponse: ({raw}) => raw?.unread_count ?? 0,
      providesTags: ['Notifications'],
    }),
    // {ids: [..]} or {all: true}
    markNotificationsRead: build.mutation({
      query: params => ({path: ENDPOINTS.NOTIFICATIONS_READ, params}),
      transformResponse: ({data}) => data,
      // show it as read at once; the refetch afterwards brings the truth
      onQueryStarted: async (params, {dispatch, queryFulfilled}) => {
        const ids = new Set(params.ids || []);
        const patches = [
          dispatch(
            thumpsApi.util.updateQueryData('getNotifications', 0, draft => {
              let changed = 0;
              draft.items.forEach(n => {
                if (!n.read && (params.all || ids.has(n.id))) {
                  n.read = true;
                  changed += 1;
                }
              });
              draft.unreadCount = params.all ? 0 : Math.max(0, draft.unreadCount - changed);
            }),
          ),
        ];
        try {
          await queryFulfilled;
        } catch (e) {
          patches.forEach(p => p.undo());
        }
      },
      invalidatesTags: ['Notifications'],
    }),
    setPushToken: build.mutation({
      query: fcmToken => ({path: ENDPOINTS.PUSH_TOKEN, params: {fcm_token: fcmToken || ''}}),
      transformResponse: ({data}) => data,
    }),

    // 2.5 Events (detail and the Version 2.6 routes)
    getEvent: build.query({
      query: eventId => ({path: ENDPOINTS.EVENT_GET(eventId)}),
      transformResponse: ({data}) => data,
      providesTags: (r, e, id) => [{type: 'Event', id}],
    }),
    // state only: draft / confirmed / cancelled (running and done follow the date)
    setEventState: build.mutation({
      query: ({eventId, state}) => ({path: ENDPOINTS.EVENT_UPDATE(eventId), params: {state}}),
      transformResponse: ({message}) => ({message}),
      invalidatesTags: (r, e, {eventId}) => [{type: 'Event', id: eventId}],
    }),
    getEventShare: build.query({
      query: eventId => ({path: ENDPOINTS.EVENT_SHARE(eventId)}),
      transformResponse: ({data}) => data,
    }),
    getEventAttendees: build.query({
      query: eventId => ({path: ENDPOINTS.EVENT_ATTENDEES(eventId)}),
      transformResponse: ({data}) => ({joined: data?.joined ?? 0, attendees: data?.attendees || []}),
      providesTags: (r, e, id) => [{type: 'Event', id: `attendees-${id}`}],
    }),
    getEventPeople: build.query({
      query: eventId => ({path: ENDPOINTS.EVENT_PEOPLE(eventId)}),
      transformResponse: ({data}) => data || [],
    }),
    getEventStats: build.query({
      query: eventId => ({path: ENDPOINTS.EVENT_STATS(eventId)}),
      transformResponse: ({data}) => data,
    }),
    inviteToEvent: build.mutation({
      query: ({eventId, partnerIds}) => ({
        path: ENDPOINTS.EVENT_INVITE(eventId),
        params: {partner_ids: partnerIds},
      }),
      transformResponse: ({data, message}) => ({...data, message}),
      invalidatesTags: (r, e, {eventId}) => [{type: 'Event', id: `attendees-${eventId}`}],
    }),
    // {token} (token, https link or thumps:// deep link) or {event_id} (invitation)
    joinEvent: build.mutation({
      query: params => ({path: ENDPOINTS.EVENT_JOIN, params}),
      transformResponse: ({data, message}) => ({...data, message}),
      invalidatesTags: r => (r?.event_id ? [{type: 'Event', id: r.event_id}] : []),
    }),
    leaveEvent: build.mutation({
      query: eventId => ({path: ENDPOINTS.EVENT_LEAVE(eventId)}),
      transformResponse: ({message}) => ({message}),
      invalidatesTags: (r, e, id) => [{type: 'Event', id}],
    }),
    // files: [{filename, data: base64}], max 10 MB each
    addEventFiles: build.mutation({
      query: ({eventId, files}) => ({path: ENDPOINTS.EVENT_FILES_ADD(eventId), params: {files}}),
      transformResponse: ({data, message}) => ({files: data || [], message}),
      invalidatesTags: (r, e, {eventId}) => [{type: 'Event', id: eventId}],
    }),
    removeEventFiles: build.mutation({
      query: ({eventId, fileIds}) => ({
        path: ENDPOINTS.EVENT_FILES_REMOVE(eventId),
        params: {file_ids: fileIds},
      }),
      transformResponse: ({data, message}) => ({files: data || [], message}),
      invalidatesTags: (r, e, {eventId}) => [{type: 'Event', id: eventId}],
    }),
    // cards the user received (legacy route): people to invite
    getReceivedShares: build.query({
      query: () => ({path: ENDPOINTS.SHARE_RECEIVED}),
      transformResponse: ({data}) => (Array.isArray(data) ? data : []),
    }),

    // 2.14 Support tickets
    getSupportTopics: build.query({
      query: () => ({path: ENDPOINTS.SUPPORT_TOPICS}),
      transformResponse: ({data}) => ({
        topics: data?.topics || [],
        links: data?.links || {},
        replyHours: data?.reply_hours ?? null,
      }),
    }),
    // status: open (default) | resolved | all
    getTickets: build.query({
      query: (status = 'open') => ({
        path: ENDPOINTS.SUPPORT_TICKETS,
        params: {status, limit: 100},
      }),
      transformResponse: ({data}) => ({
        tickets: data?.tickets || [],
        total: data?.total ?? 0,
        counts: data?.counts || {open: 0, resolved: 0, all: 0},
      }),
      providesTags: [{type: 'Tickets', id: 'LIST'}],
    }),
    getTicket: build.query({
      query: ticketId => ({path: ENDPOINTS.SUPPORT_TICKET, params: {ticket_id: ticketId}}),
      transformResponse: ({data}) => data,
      providesTags: (r, e, id) => [{type: 'Tickets', id}],
    }),
    // {topic, subject, description, mobile?, files?, link?}
    createTicket: build.mutation({
      query: params => ({path: ENDPOINTS.SUPPORT_TICKET_CREATE, params}),
      transformResponse: ({data, message}) => ({ticket: data, message}),
      onQueryStarted: (arg, api) => storeTicket(api),
      invalidatesTags: [{type: 'Tickets', id: 'LIST'}],
    }),
    replyTicket: build.mutation({
      query: ({ticketId, message, files}) => ({
        path: ENDPOINTS.SUPPORT_TICKET_REPLY,
        params: {ticket_id: ticketId, message, ...(files?.length ? {files} : {})},
      }),
      transformResponse: ({data, message}) => ({ticket: data, message}),
      onQueryStarted: (arg, api) => storeTicket(api),
      invalidatesTags: [{type: 'Tickets', id: 'LIST'}],
    }),
    solveTicket: build.mutation({
      query: ticketId => ({path: ENDPOINTS.SUPPORT_TICKET_SOLVE, params: {ticket_id: ticketId}}),
      transformResponse: ({data, message}) => ({ticket: data, message}),
      onQueryStarted: (arg, api) => storeTicket(api),
      invalidatesTags: [{type: 'Tickets', id: 'LIST'}],
    }),
    reopenTicket: build.mutation({
      query: ticketId => ({path: ENDPOINTS.SUPPORT_TICKET_REOPEN, params: {ticket_id: ticketId}}),
      transformResponse: ({data, message}) => ({ticket: data, message}),
      onQueryStarted: (arg, api) => storeTicket(api),
      invalidatesTags: [{type: 'Tickets', id: 'LIST'}],
    }),
    getTicketAttachment: build.mutation({
      query: ({ticketId, attachmentId}) => ({
        path: ENDPOINTS.SUPPORT_ATTACHMENT,
        params: {ticket_id: ticketId, attachment_id: attachmentId},
      }),
      transformResponse: ({data}) => data,
    }),

    // {id_token} from Firebase, or {test_code, mobile} on test databases
    verifyMobile: build.mutation({
      query: params => ({path: ENDPOINTS.PROFILE_MOBILE_VERIFY, params}),
      transformResponse: ({data, message}) => ({completion: data, message}),
      onQueryStarted: (arg, api) => storeCompletion(api),
    }),
    // {image: base64} or {remove: true}
    updateProfilePhoto: build.mutation({
      query: params => ({path: ENDPOINTS.PROFILE_PHOTO, params}),
      transformResponse: ({data, message}) => ({completion: data, message}),
      onQueryStarted: (arg, api) => storeCompletion(api),
    }),
  }),
});

// Ticket routes answer with the whole ticket: keep it for the ticket screen.
async function storeTicket({dispatch, queryFulfilled}) {
  try {
    const {data} = await queryFulfilled;
    if (data?.ticket?.id) {
      dispatch(thumpsApi.util.upsertQueryData('getTicket', data.ticket.id, data.ticket));
    }
  } catch (e) {
    // the screen shows the error
  }
}

// Both profile routes answer with the new completion object: keep it.
async function storeCompletion({dispatch, queryFulfilled}) {
  try {
    const {data} = await queryFulfilled;
    if (data?.completion) {
      dispatch(
        thumpsApi.util.upsertQueryData('getProfileCompletion', undefined, data.completion),
      );
    }
  } catch (e) {
    // the screen shows the error
  }
}

export const {
  useGetPlansQuery,
  useGetMySubscriptionQuery,
  useGetQuoteQuery,
  useSubscribeMutation,
  useSetNextPlanMutation,
  useGetShopProductsQuery,
  useGetWebLoginLinkMutation,
  useGetOrdersQuery,
  useGetOrderQuery,
  useGetInvoicesQuery,
  useGetInvoicePdfMutation,
  useGetProfileCompletionQuery,
  useVerifyMobileMutation,
  useUpdateProfilePhotoMutation,
  useGetPointsQuery,
  useGetPointsHistoryQuery,
  useGetWithdrawalsQuery,
  useRequestWithdrawalMutation,
  useGetNfcCardsQuery,
  useActivateNfcCardMutation,
  useSetNfcCardBusinessesMutation,
  useBlockNfcCardMutation,
  useGetNfcCardTapsQuery,
  useGetMyBusinessesQuery,
  useGetNotificationsQuery,
  useGetUnreadCountQuery,
  useMarkNotificationsReadMutation,
  useSetPushTokenMutation,
  useGetEventQuery,
  useSetEventStateMutation,
  useGetEventShareQuery,
  useGetEventAttendeesQuery,
  useGetEventPeopleQuery,
  useGetEventStatsQuery,
  useInviteToEventMutation,
  useJoinEventMutation,
  useLeaveEventMutation,
  useAddEventFilesMutation,
  useRemoveEventFilesMutation,
  useGetReceivedSharesQuery,
  useGetSupportTopicsQuery,
  useGetTicketsQuery,
  useGetTicketQuery,
  useCreateTicketMutation,
  useReplyTicketMutation,
  useSolveTicketMutation,
  useReopenTicketMutation,
  useGetTicketAttachmentMutation,
} = thumpsApi;

export {PAGE_SIZE};
