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
  tagTypes: ['Subscription', 'Orders', 'Invoices', 'Profile', 'Points', 'Withdrawals'],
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
      invalidatesTags: ['Points', 'Withdrawals'],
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
} = thumpsApi;

export {PAGE_SIZE};
