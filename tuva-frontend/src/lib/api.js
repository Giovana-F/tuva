import axios from 'axios'

const api = axios.create({
  baseURL: 'https://tuva-backend-801y.onrender.com',
})

export default api