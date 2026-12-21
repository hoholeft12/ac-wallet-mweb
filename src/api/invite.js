import request from '@/utils/request'

/** 邀请返佣首页，需登录。data: inviteCode / inviteUrl / todayUsd / totalUsd / claimableUsd / stats */
export const getRebate = (config = {}) => request({ url: '/biz/rebate', method: 'GET', ...config })

/** 分享卡片邀请信息，需登录。data: inviteCode / inviteUrl */
export const getInviteInfo = (config = {}) => request({ url: '/biz/invite/info', method: 'GET', ...config })
