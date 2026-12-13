export const UNINSTALL_SURVEY_URL = 'https://docs.google.com/forms/d/e/1FAIpQLScBWC2ssIZNaDMhG2g0hLU7tiF-7A5NEmPREJ-7oFsWsR6rLw/viewform';

type UninstallSurveyRuntime = {
  setUninstallURL?: (url: string) => void;
};

export function registerUninstallSurvey(runtime: UninstallSurveyRuntime | undefined): void {
  if (runtime?.setUninstallURL) runtime.setUninstallURL(UNINSTALL_SURVEY_URL);
}
