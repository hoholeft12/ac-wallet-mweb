import request from '@/utils/request'

/** 邀请返佣首页，需登录。data: inviteCode / inviteUrl / todayUsd / totalUsd / claimableUsd / stats */
export const getRebate = (config = {}) => request({ url: '/biz/rebate', method: 'GET', ...config })
