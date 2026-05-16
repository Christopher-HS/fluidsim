export function loadConfig(){
  const response = fetch('./config.json');
  const config = response.json();
  return config;
}
