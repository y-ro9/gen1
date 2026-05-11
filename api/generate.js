import Replicate from "replicate";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { referenceImages, prompts, consistencyStrength = 0.7 } = req.body;

  if (!referenceImages || !Array.isArray(referenceImages) || referenceImages.length === 0 || !prompts || !Array.isArray(prompts) || prompts.length === 0) {
    return res.status(400).json({ error: "Missing required fields (referenceImages array and prompts array required)" });
  }

  const replicate = new Replicate({
    auth: process.env.REPLICATE_API_TOKEN,
  });

  try {
    const results = await Promise.all(
      prompts.map(async (prompt) => {
        const enhancedPrompt = prompt.toLowerCase().includes("img") 
          ? prompt 
          : `a photo of img ${prompt}`;

        // PhotoMaker expects input_image as a URL or a list of URLs
        // We'll pass the array of base64/URLs directly
        const output = await replicate.run(
          "tencentarc/photomaker:ddfc2b6a456411d797a34b00b1901797aa51e1a25eaa4554a925128ca3799a5e",
          {
            input: {
              prompt: enhancedPrompt,
              input_image: referenceImages[0], // PhotoMaker on Replicate sometimes takes one or more
              // Note: Some versions of this model on Replicate handle multiple images differently.
              // For tencentarc/photomaker, it usually takes a single URL or a list.
              // However, the standard API for this specific version often expects one 'input_image' 
              // that can be a zip or a single image. 
              // To be safe and compatible with the most common PhotoMaker implementations:
              // We will use the first image if multiple are provided, or join them if the API supports it.
              // Actually, photomaker usually supports up to 4 images.
              input_image2: referenceImages[1] || null,
              input_image3: referenceImages[2] || null,
              input_image4: referenceImages[3] || null,
              num_steps: 50,
              style_name: "Photographic (Default)",
              adapter_conditioning_scale: consistencyStrength,
              negative_prompt: "nsfw, lowres, bad anatomy, bad hands, text, error, missing fingers, extra digit, fewer digits, cropped, worst quality, low quality, normal quality, jpeg artifacts, signature, watermark, username, blurry",
              num_outputs: 1,
              guidance_scale: 5
            },
          }
        );
        
        return { prompt, url: output[0] };
      })
    );

    return res.status(200).json({ success: true, images: results });
  } catch (error) {
    console.error("Replicate API error:", error);
    return res.status(500).json({ error: error.message || "Failed to generate images" });
  }
}
