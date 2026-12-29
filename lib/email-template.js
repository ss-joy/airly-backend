exports.emaiTemplatelHtml = (
  name,
  country,
  email,
  phone,
  portfolioLink,
  githubLink,
  cvLink,
  additionalDetails
) => {
  const htmlTemplate = `
          <div
            style="
              font-family: Helvetica, Arial, sans-serif;
              min-width: 1000px;
              overflow: auto;
              line-height: 2;
            "
          >
            <div style="margin: 50px auto; width: 70%; padding: 20px 0">
              <div style="border-bottom: 1px solid #eee">
                <a
                  href=""
                  style="
                    font-size: 1.4em;
                    color: #3052b5;
                    text-decoration: none;
                    font-weight: 600;
                  "
                  >Airly Studio Recruitment Response</a
                >
              </div>
              <p style="font-size: 1.1em">Name: ${name}</p>
              <p style="font-size: 1.1em">Country: ${country}</p>
              <p style="font-size: 1.1em">Email: ${email}</p>
             ${
               phone
                 ? `<p style="font-size: 1.1em">Phone: ${
                     phone ? phone : ""
                   }</p>`
                 : ""
             }
              ${
                portfolioLink
                  ? `<p style="font-size: 1.1em">Portfolio Link:
                       <a href="${portfolioLink}">${
                      portfolioLink ? portfolioLink : ""
                    }</a>
                     </p>`
                  : ""
              }
               ${
                 githubLink
                   ? `<p style="font-size: 1.1em">

                     Portfolio Link:
                     <a href="${githubLink}" >${
                       githubLink ? githubLink : ""
                     }</a>

                     </p>`
                   : ""
               }

              ${
                cvLink
                  ? `<p style="font-size: 1.1em">
                    Cv Link:
                     <a href="${cvLink}">${cvLink ? cvLink : ""}</a>

                  </p>`
                  : ""
              }

              ${
                additionalDetails
                  ? `<p style="font-size: 1.1em">
                    Additional Details: 
                    ${additionalDetails ? additionalDetails : ""}
                  </p>`
                  : ""
              }

              <hr style="border: none; border-top: 1px solid #eee" />
              <div
                style="
                  float: right;
                  padding: 8px 0;
                  color: #aaa;
                  font-size: 0.8em;
                  line-height: 1;
                  font-weight: 300;
                "
              >
                <p>Airly Studio</p>
              </div>
            </div>
          </div>
      `;
  return htmlTemplate;
};
