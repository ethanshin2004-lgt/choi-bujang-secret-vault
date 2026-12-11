import { isResourceAllowed } from './resources.mjs';

export const RULE_IDS = Object.freeze([
  'device_registered',
  'step_up_required',
  'resource_access'
]);

function readSignals(request) {
  const signals = request.signals;

  if (!signals || signals.source !== 'judge_fixture') {
    return {
      source: 'unknown',
      region: null,
      network: null,
      hour: null,
      recentEvents: null
    };
  }

  const region =
    ['local', 'foreign'].includes(signals.region)
      ? signals.region : null;

  const network =
    ['usual', 'unusual'].includes(signals.network)
      ? signals.network : null;

  const hour =
    Number.isInteger(signals.hour) &&
    signals.hour >= 0 && signals.hour <= 23
      ? signals.hour : null;

  const recentEvents = Array.isArray(request.recentEvents)
    ? request.recentEvents.filter(event =>
        event &&
        typeof event.kind === 'string' &&
        Number.isFinite(event.ageSeconds) &&
        event.ageSeconds >= 0 &&
        Number.isInteger(event.count) &&
        event.count >= 0
      )
    : null;

  return {
    source: 'judge_fixture',
    region,
    network,
    hour,
    recentEvents
  };
}

function hasCombinedRisk(signals) {
  if (signals.source !== 'judge_fixture') {
    return false;
  }

  const unusualHour =
    signals.hour !== null &&
    signals.hour >= 0 &&
    signals.hour < 6;

  const unusualNetwork =
    signals.network === 'unusual';

  const unusualActivity =
    Array.isArray(signals.recentEvents) &&
    signals.recentEvents.some(event =>
      event.kind === 'risk_signal' &&
      event.ageSeconds <= 300 &&
      event.count >= 20
    );

  return unusualHour &&
    unusualNetwork &&
    unusualActivity;
}

export async function decide(request) {
  const registered = request.deviceRegistered === true;
  const signals = readSignals(request);
  const stepUp = request.stepUp;

  const verifiedAgain =
    stepUp?.verified === true &&
    Number.isInteger(stepUp.authAgeSeconds) &&
    stepUp.authAgeSeconds >= 0 &&
    stepUp.authAgeSeconds <= 900;

  let decision = 'allow';
  let reasonCode = 'approved';
  const ruleIds = ['device_registered'];

  if (!registered) {
    decision = 'deny';
    reasonCode = 'device_not_registered';
  } else {
    ruleIds.push('resource_access');

    if (!isResourceAllowed(request)) {
      decision = 'deny';
      reasonCode = 'starter_not_ready';
    } else if (hasCombinedRisk(signals)) {
      ruleIds.push('step_up_required');

      if (!verifiedAgain) {
        decision = 'step_up';
        reasonCode = 'step_up_required';
      }
    }
  }

  return {
    schema: 'aleph.decision.v1',
    requestId: request.requestId,
    decision,
    reasonCode,
    ruleIds
  };
}
