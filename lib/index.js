const ip3country = require("ip3country");
const countries = require("i18n-iso-countries");

ip3country.init();

function addCountryCodesAndNames(result) {
  return result.map((res) => {
    const countryCode = ip3country.lookupStr(res.ip_address);
    const countryName = countries.getName(countryCode, "en");
    return {
      ...res,
      countryCode,
      countryName: countryName ? countryName : null,
    };
  });
}
module.exports = { addCountryCodesAndNames };
