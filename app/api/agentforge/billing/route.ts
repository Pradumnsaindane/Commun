import { agentForgeContext, agentForgeDatabaseError, isUuid } from '@/server/agentforge/http'

export async function GET(request: Request) {
  const { context, response } = await agentForgeContext()
  if (response) return response
  const workspaceId = new URL(request.url).searchParams.get('workspace_id')
  if (!isUuid(workspaceId)) return Response.json({ error: 'Choose a valid workspace.' }, { status: 400 })
  const [{ data: subscription, error: subscriptionError }, { data: transactions, error: transactionError }] = await Promise.all([
    context!.supabase.from('agentforge_subscriptions').select('id,plan,status,billing_period,current_period_end,cancel_at_period_end').eq('workspace_id', workspaceId).maybeSingle(),
    context!.supabase.from('agentforge_transactions').select('id,created_at,invoice_id,plan,amount_minor,currency,status,invoice_url').eq('workspace_id', workspaceId).order('created_at', { ascending: false }).limit(100),
  ])
  if (subscriptionError || transactionError) return agentForgeDatabaseError(subscriptionError ?? transactionError, 'Billing history could not be loaded.')
  return Response.json({ subscription, transactions: transactions ?? [] })
}
