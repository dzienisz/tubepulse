import { describe, expect, it, vi } from 'vitest';
import { registerUninstallSurvey, UNINSTALL_SURVEY_URL } from '../uninstall-survey';

describe('uninstall survey', () => {
  it('registers the anonymous uninstall survey URL', () => {
    const setUninstallURL = vi.fn();

    registerUninstallSurvey({ setUninstallURL });

    expect(setUninstallURL).toHaveBeenCalledTimes(1);
    expect(setUninstallURL).toHaveBeenCalledWith(UNINSTALL_SURVEY_URL);
  });
});
