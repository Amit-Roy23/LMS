import { EditablePolicy, policyMetadata } from '../../components/legal/editable-policy';

export const revalidate = 60;

export function generateMetadata() {
  return policyMetadata('subscription-policy', '/subscription-policy', 'Subscription Policy');
}

/** Learner / Innovator / Master terms, linked from the plan cards and the subscription page (editable in Console → Website). */
export default function SubscriptionPolicyPage() {
  return <EditablePolicy slug="subscription-policy" path="/subscription-policy" fallbackTitle="Subscription Policy" />;
}
